from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import csv
import io

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

JWT_SECRET = os.environ.get('JWT_SECRET', 'neet-prep-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'

# ==================== MODELS ====================

class UserRole:
    ADMIN = "admin"
    TEACHER = "teacher"
    STUDENT = "student"

class Subject:
    PHYSICS = "Physics"
    CHEMISTRY = "Chemistry"
    BOTANY = "Botany"
    ZOOLOGY = "Zoology"

class Difficulty:
    EASY = "Easy"
    MEDIUM = "Medium"
    HARD = "Hard"

class TestStatus:
    SCHEDULED = "scheduled"
    ONGOING = "ongoing"
    COMPLETED = "completed"
    SUBMITTED = "submitted"

# Request/Response Models
class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str
    batch_id: Optional[str] = None
    mobile: Optional[str] = None
    student_class: Optional[str] = None
    teacher_code: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    batch_id: Optional[str] = None
    mobile: Optional[str] = None
    student_class: Optional[str] = None
    created_at: str

class TokenResponse(BaseModel):
    token: str
    user: UserResponse

class BatchCreate(BaseModel):
    name: str
    description: Optional[str] = None

class BatchResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    teacher_id: str
    teacher_name: str
    student_count: int
    created_at: str

class QuestionOption(BaseModel):
    text: str
    label: str

class QuestionCreate(BaseModel):
    question_text: str
    options: List[QuestionOption]
    correct_option: str
    subject: str
    chapter: str
    difficulty: str
    marks: int = 4
    negative_marks: int = 1

class QuestionResponse(BaseModel):
    id: str
    question_text: str
    options: List[QuestionOption]
    correct_option: str
    subject: str
    chapter: str
    difficulty: str
    marks: int
    negative_marks: int
    created_by: str
    created_at: str

class TestCreate(BaseModel):
    title: str
    description: Optional[str] = None
    duration_mins: int
    subjects: List[str]
    batch_ids: List[str]
    question_ids: List[str]
    scheduled_date: Optional[str] = None
    test_type: str = "Full Syllabus"

class TestResponse(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    duration_mins: int
    subjects: List[str]
    total_questions: int
    total_marks: int
    created_by: str
    created_by_name: str
    batch_ids: List[str]
    scheduled_date: Optional[str] = None
    test_type: str
    created_at: str

class AnswerSubmit(BaseModel):
    question_id: str
    selected_option: Optional[str] = None
    marked_for_review: bool = False
    time_spent: int = 0

class TestAttemptStart(BaseModel):
    test_id: str

class TestAttemptResponse(BaseModel):
    id: str
    test_id: str
    student_id: str
    start_time: str
    end_time: Optional[str] = None
    status: str
    answers: List[Dict[str, Any]]
    score: Optional[float] = None

class ResultResponse(BaseModel):
    id: str
    attempt_id: str
    student_id: str
    student_name: str
    test_id: str
    test_title: str
    total_score: float
    total_questions: int
    correct_answers: int
    wrong_answers: int
    unanswered: int
    accuracy: float
    subject_scores: Dict[str, Any]
    time_spent: int
    rank: Optional[int] = None
    created_at: str

# ==================== AUTH UTILITIES ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = decode_token(token)
    user = await db.users.find_one({"id": payload['user_id']}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

def require_role(required_roles: List[str]):
    async def role_checker(user: dict = Depends(get_current_user)):
        if user['role'] not in required_roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return role_checker

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserRegister):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    if user_data.role not in [UserRole.TEACHER, UserRole.STUDENT]:
        raise HTTPException(status_code=400, detail="Invalid role")
    
    if user_data.role == UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin registration not allowed")
    
    # Verify teacher code for teacher registration
    if user_data.role == UserRole.TEACHER:
        if user_data.teacher_code != "Jaswant@123":
            raise HTTPException(status_code=403, detail="Invalid teacher verification code")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "name": user_data.name,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "role": user_data.role,
        "batch_id": user_data.batch_id,
        "mobile": user_data.mobile if user_data.role == UserRole.STUDENT else None,
        "student_class": user_data.student_class if user_data.role == UserRole.STUDENT else None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    token = create_token(user_id, user_data.email, user_data.role)
    
    user_response = UserResponse(
        id=user_id,
        name=user_data.name,
        email=user_data.email,
        role=user_data.role,
        batch_id=user_data.batch_id,
        mobile=user_data.mobile,
        student_class=user_data.student_class,
        created_at=user_doc["created_at"]
    )
    
    return TokenResponse(token=token, user=user_response)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user['id'], user['email'], user['role'])
    
    user_response = UserResponse(
        id=user['id'],
        name=user['name'],
        email=user['email'],
        role=user['role'],
        batch_id=user.get('batch_id'),
        mobile=user.get('mobile'),
        student_class=user.get('student_class'),
        created_at=user['created_at']
    )
    
    return TokenResponse(token=token, user=user_response)

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return UserResponse(
        id=user['id'],
        name=user['name'],
        email=user['email'],
        role=user['role'],
        batch_id=user.get('batch_id'),
        mobile=user.get('mobile'),
        student_class=user.get('student_class'),
        created_at=user['created_at']
    )

# ==================== BATCH ROUTES ====================

@api_router.post("/batches", response_model=BatchResponse)
async def create_batch(batch_data: BatchCreate, user: dict = Depends(require_role([UserRole.ADMIN, UserRole.TEACHER]))):
    batch_id = str(uuid.uuid4())
    batch_doc = {
        "id": batch_id,
        "name": batch_data.name,
        "description": batch_data.description,
        "teacher_id": user['id'],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.batches.insert_one(batch_doc)
    
    student_count = await db.users.count_documents({"batch_id": batch_id})
    
    return BatchResponse(
        id=batch_id,
        name=batch_data.name,
        description=batch_data.description,
        teacher_id=user['id'],
        teacher_name=user['name'],
        student_count=student_count,
        created_at=batch_doc['created_at']
    )

@api_router.get("/batches", response_model=List[BatchResponse])
async def get_batches(user: dict = Depends(get_current_user)):
    if user['role'] == UserRole.STUDENT:
        if not user.get('batch_id'):
            return []
        batches = await db.batches.find({"id": user['batch_id']}, {"_id": 0}).to_list(100)
    elif user['role'] == UserRole.TEACHER:
        batches = await db.batches.find({}, {"_id": 0}).to_list(100)
    else:
        batches = await db.batches.find({}, {"_id": 0}).to_list(100)
    
    result = []
    for batch in batches:
        teacher = await db.users.find_one({"id": batch['teacher_id']}, {"_id": 0})
        student_count = await db.users.count_documents({"batch_id": batch['id']})
        result.append(BatchResponse(
            id=batch['id'],
            name=batch['name'],
            description=batch.get('description'),
            teacher_id=batch['teacher_id'],
            teacher_name=teacher['name'] if teacher else "Unknown",
            student_count=student_count,
            created_at=batch['created_at']
        ))
    
    return result

@api_router.get("/batches/public", response_model=List[BatchResponse])
async def get_public_batches():
    batches = await db.batches.find({}, {"_id": 0}).to_list(100)
    
    result = []
    for batch in batches:
        teacher = await db.users.find_one({"id": batch['teacher_id']}, {"_id": 0})
        student_count = await db.users.count_documents({"batch_id": batch['id']})
        result.append(BatchResponse(
            id=batch['id'],
            name=batch['name'],
            description=batch.get('description'),
            teacher_id=batch['teacher_id'],
            teacher_name=teacher['name'] if teacher else "Unknown",
            student_count=student_count,
            created_at=batch['created_at']
        ))
    
    return result

# ==================== QUESTION ROUTES ====================

@api_router.post("/questions", response_model=QuestionResponse)
async def create_question(question_data: QuestionCreate, user: dict = Depends(require_role([UserRole.ADMIN, UserRole.TEACHER]))):
    question_id = str(uuid.uuid4())
    question_doc = {
        "id": question_id,
        "question_text": question_data.question_text,
        "options": [opt.model_dump() for opt in question_data.options],
        "correct_option": question_data.correct_option,
        "subject": question_data.subject,
        "chapter": question_data.chapter,
        "difficulty": question_data.difficulty,
        "marks": question_data.marks,
        "negative_marks": question_data.negative_marks,
        "created_by": user['id'],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.questions.insert_one(question_doc)
    
    return QuestionResponse(**question_doc)

@api_router.post("/questions/upload-csv")
async def upload_questions_csv(file: UploadFile = File(...), user: dict = Depends(require_role([UserRole.ADMIN, UserRole.TEACHER]))):
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")
    
    contents = await file.read()
    csv_file = io.StringIO(contents.decode('utf-8'))
    reader = csv.DictReader(csv_file)
    
    questions_added = 0
    for row in reader:
        try:
            options = [
                QuestionOption(text=row['option_a'], label='A'),
                QuestionOption(text=row['option_b'], label='B'),
                QuestionOption(text=row['option_c'], label='C'),
                QuestionOption(text=row['option_d'], label='D')
            ]
            
            question_id = str(uuid.uuid4())
            question_doc = {
                "id": question_id,
                "question_text": row['question_text'],
                "options": [opt.model_dump() for opt in options],
                "correct_option": row['correct_option'].upper(),
                "subject": row['subject'],
                "chapter": row['chapter'],
                "difficulty": row.get('difficulty', 'Medium'),
                "marks": int(row.get('marks', 4)),
                "negative_marks": int(row.get('negative_marks', 1)),
                "created_by": user['id'],
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            
            await db.questions.insert_one(question_doc)
            questions_added += 1
        except Exception as e:
            logging.error(f"Error processing row: {e}")
            continue
    
    return {"message": f"Successfully added {questions_added} questions", "count": questions_added}

@api_router.post("/questions/upload-pdf")
async def upload_questions_pdf(
    questions_file: UploadFile = File(...), 
    answer_key_file: UploadFile = File(...),
    user: dict = Depends(require_role([UserRole.ADMIN, UserRole.TEACHER]))
):
    if not questions_file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Questions file must be a PDF")
    
    if not answer_key_file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Answer key file must be a PDF")
    
    try:
        import pdfplumber
        import openai
        
        # Read questions PDF
        questions_contents = await questions_file.read()
        questions_text = ""
        
        with pdfplumber.open(io.BytesIO(questions_contents)) as pdf:
            for page in pdf.pages:
                questions_text += page.extract_text() + "\n"
        
        if not questions_text.strip():
            raise HTTPException(status_code=400, detail="No text found in questions PDF")
        
        # Read answer key PDF
        answer_key_contents = await answer_key_file.read()
        answer_key_text = ""
        
        with pdfplumber.open(io.BytesIO(answer_key_contents)) as pdf:
            for page in pdf.pages:
                answer_key_text += page.extract_text() + "\n"
        
        if not answer_key_text.strip():
            raise HTTPException(status_code=400, detail="No text found in answer key PDF")
        
        # Use OpenAI to parse questions and answers
        openai.api_key = os.environ.get('EMERGENT_LLM_KEY', 'sk-emergent-c1aBb82Cc36F1355dA')
        openai.base_url = "https://api.emergentagi.com/v1"
        
        prompt = f"""Extract NEET exam questions from the questions PDF and match them with answers from the answer key PDF.

QUESTIONS PDF:
{questions_text[:3000]}

ANSWER KEY PDF:
{answer_key_text[:2000]}

For each question, extract:
1. Question text
2. Four options (A, B, C, D)
3. Correct answer (match from answer key)
4. Subject (Physics, Chemistry, Botany, or Zoology)
5. Chapter name
6. Difficulty (Easy, Medium, or Hard)

Return ONLY a JSON array (no additional text):
[
  {{
    "question_text": "...",
    "option_a": "...",
    "option_b": "...",
    "option_c": "...",
    "option_d": "...",
    "correct_option": "A",
    "subject": "Physics",
    "chapter": "...",
    "difficulty": "Medium"
  }}
]"""

        response = openai.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": "You are a NEET question paper parser. Extract questions and match with answer keys. Return only valid JSON."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.1
        )
        
        result_text = response.choices[0].message.content.strip()
        
        # Extract JSON from response
        import json
        import re
        json_match = re.search(r'\[.*\]', result_text, re.DOTALL)
        if json_match:
            questions_data = json.loads(json_match.group())
        else:
            questions_data = json.loads(result_text)
        
        # Add questions to database
        questions_added = 0
        for q_data in questions_data:
            try:
                options = [
                    QuestionOption(text=q_data['option_a'], label='A'),
                    QuestionOption(text=q_data['option_b'], label='B'),
                    QuestionOption(text=q_data['option_c'], label='C'),
                    QuestionOption(text=q_data['option_d'], label='D')
                ]
                
                question_id = str(uuid.uuid4())
                question_doc = {
                    "id": question_id,
                    "question_text": q_data['question_text'],
                    "options": [opt.model_dump() for opt in options],
                    "correct_option": q_data['correct_option'].upper(),
                    "subject": q_data['subject'],
                    "chapter": q_data['chapter'],
                    "difficulty": q_data.get('difficulty', 'Medium'),
                    "marks": 4,
                    "negative_marks": 1,
                    "created_by": user['id'],
                    "created_at": datetime.now(timezone.utc).isoformat()
                }
                
                await db.questions.insert_one(question_doc)
                questions_added += 1
            except Exception as e:
                logging.error(f"Error processing question: {e}")
                continue
        
        return {"message": f"Successfully extracted and added {questions_added} questions from PDFs", "count": questions_added}
        
    except Exception as e:
        logging.error(f"Error processing PDFs: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to process PDFs: {str(e)}")

@api_router.get("/questions", response_model=List[QuestionResponse])
async def get_questions(subject: Optional[str] = None, chapter: Optional[str] = None, difficulty: Optional[str] = None, user: dict = Depends(require_role([UserRole.ADMIN, UserRole.TEACHER]))):
    query = {}
    if subject:
        query['subject'] = subject
    if chapter:
        query['chapter'] = chapter
    if difficulty:
        query['difficulty'] = difficulty
    
    questions = await db.questions.find(query, {"_id": 0}).to_list(1000)
    return [QuestionResponse(**q) for q in questions]

@api_router.get("/questions/chapters")
async def get_chapters(subject: str, user: dict = Depends(get_current_user)):
    chapters = await db.questions.distinct("chapter", {"subject": subject})
    return {"chapters": chapters}

# ==================== TEST ROUTES ====================

@api_router.post("/tests", response_model=TestResponse)
async def create_test(test_data: TestCreate, user: dict = Depends(require_role([UserRole.ADMIN, UserRole.TEACHER]))):
    test_id = str(uuid.uuid4())
    
    questions = await db.questions.find({"id": {"$in": test_data.question_ids}}, {"_id": 0}).to_list(1000)
    total_marks = sum(q['marks'] for q in questions)
    
    test_doc = {
        "id": test_id,
        "title": test_data.title,
        "description": test_data.description,
        "duration_mins": test_data.duration_mins,
        "subjects": test_data.subjects,
        "total_questions": len(test_data.question_ids),
        "total_marks": total_marks,
        "created_by": user['id'],
        "batch_ids": test_data.batch_ids,
        "question_ids": test_data.question_ids,
        "scheduled_date": test_data.scheduled_date,
        "test_type": test_data.test_type,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.tests.insert_one(test_doc)
    
    return TestResponse(
        id=test_id,
        title=test_data.title,
        description=test_data.description,
        duration_mins=test_data.duration_mins,
        subjects=test_data.subjects,
        total_questions=len(test_data.question_ids),
        total_marks=total_marks,
        created_by=user['id'],
        created_by_name=user['name'],
        batch_ids=test_data.batch_ids,
        scheduled_date=test_data.scheduled_date,
        test_type=test_data.test_type,
        created_at=test_doc['created_at']
    )

@api_router.get("/tests", response_model=List[TestResponse])
async def get_tests(user: dict = Depends(get_current_user)):
    query = {}
    
    if user['role'] == UserRole.STUDENT:
        if user.get('batch_id'):
            query['batch_ids'] = user['batch_id']
        else:
            return []
    elif user['role'] == UserRole.TEACHER:
        query['created_by'] = user['id']
    
    tests = await db.tests.find(query, {"_id": 0}).to_list(1000)
    
    result = []
    for test in tests:
        creator = await db.users.find_one({"id": test['created_by']}, {"_id": 0})
        result.append(TestResponse(
            id=test['id'],
            title=test['title'],
            description=test.get('description'),
            duration_mins=test['duration_mins'],
            subjects=test['subjects'],
            total_questions=test['total_questions'],
            total_marks=test['total_marks'],
            created_by=test['created_by'],
            created_by_name=creator['name'] if creator else "Unknown",
            batch_ids=test['batch_ids'],
            scheduled_date=test.get('scheduled_date'),
            test_type=test['test_type'],
            created_at=test['created_at']
        ))
    
    return result

@api_router.get("/tests/{test_id}")
async def get_test_details(test_id: str, user: dict = Depends(get_current_user)):
    test = await db.tests.find_one({"id": test_id}, {"_id": 0})
    if not test:
        raise HTTPException(status_code=404, detail="Test not found")
    
    questions = await db.questions.find({"id": {"$in": test['question_ids']}}, {"_id": 0}).to_list(1000)
    
    if user['role'] == UserRole.STUDENT:
        questions = [{"id": q['id'], "question_text": q['question_text'], "options": q['options'], "subject": q['subject'], "marks": q['marks'], "negative_marks": q['negative_marks']} for q in questions]
    
    return {**test, "questions": questions}

# ==================== TEST ATTEMPT ROUTES ====================

@api_router.post("/test-attempts/start", response_model=TestAttemptResponse)
async def start_test_attempt(data: TestAttemptStart, user: dict = Depends(require_role([UserRole.STUDENT]))):
    existing = await db.test_attempts.find_one({"test_id": data.test_id, "student_id": user['id'], "status": {"$in": [TestStatus.ONGOING, TestStatus.SUBMITTED]}})
    if existing:
        return TestAttemptResponse(**existing)
    
    attempt_id = str(uuid.uuid4())
    attempt_doc = {
        "id": attempt_id,
        "test_id": data.test_id,
        "student_id": user['id'],
        "start_time": datetime.now(timezone.utc).isoformat(),
        "end_time": None,
        "status": TestStatus.ONGOING,
        "answers": [],
        "score": None
    }
    
    await db.test_attempts.insert_one(attempt_doc)
    return TestAttemptResponse(**attempt_doc)

@api_router.post("/test-attempts/{attempt_id}/answer")
async def save_answer(attempt_id: str, answer: AnswerSubmit, user: dict = Depends(require_role([UserRole.STUDENT]))):
    attempt = await db.test_attempts.find_one({"id": attempt_id, "student_id": user['id']})
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    
    if attempt['status'] != TestStatus.ONGOING:
        raise HTTPException(status_code=400, detail="Test already submitted")
    
    answers = attempt.get('answers', [])
    
    existing_idx = next((i for i, a in enumerate(answers) if a['question_id'] == answer.question_id), None)
    
    answer_doc = {
        "question_id": answer.question_id,
        "selected_option": answer.selected_option,
        "marked_for_review": answer.marked_for_review,
        "time_spent": answer.time_spent
    }
    
    if existing_idx is not None:
        answers[existing_idx] = answer_doc
    else:
        answers.append(answer_doc)
    
    await db.test_attempts.update_one({"id": attempt_id}, {"$set": {"answers": answers}})
    
    return {"message": "Answer saved", "status": "success"}

@api_router.post("/test-attempts/{attempt_id}/submit")
async def submit_test(attempt_id: str, user: dict = Depends(require_role([UserRole.STUDENT]))):
    attempt = await db.test_attempts.find_one({"id": attempt_id, "student_id": user['id']})
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found")
    
    test = await db.tests.find_one({"id": attempt['test_id']}, {"_id": 0})
    if not test:
        raise HTTPException(status_code=404, detail="Test not found")
    
    questions = await db.questions.find({"id": {"$in": test['question_ids']}}, {"_id": 0}).to_list(1000)
    question_map = {q['id']: q for q in questions}
    
    total_score = 0
    correct_answers = 0
    wrong_answers = 0
    subject_scores = {}
    
    for answer in attempt.get('answers', []):
        question = question_map.get(answer['question_id'])
        if not question:
            continue
        
        subject = question['subject']
        if subject not in subject_scores:
            subject_scores[subject] = {"correct": 0, "wrong": 0, "unanswered": 0, "score": 0, "total": 0}
        
        subject_scores[subject]['total'] += question['marks']
        
        if answer['selected_option'] == question['correct_option']:
            total_score += question['marks']
            correct_answers += 1
            subject_scores[subject]['correct'] += 1
            subject_scores[subject]['score'] += question['marks']
        elif answer['selected_option']:
            total_score -= question['negative_marks']
            wrong_answers += 1
            subject_scores[subject]['wrong'] += 1
            subject_scores[subject]['score'] -= question['negative_marks']
    
    unanswered = len(questions) - len([a for a in attempt.get('answers', []) if a.get('selected_option')])
    for q in questions:
        if not any(a['question_id'] == q['id'] and a.get('selected_option') for a in attempt.get('answers', [])):
            subject = q['subject']
            if subject not in subject_scores:
                subject_scores[subject] = {"correct": 0, "wrong": 0, "unanswered": 0, "score": 0, "total": q['marks']}
            subject_scores[subject]['unanswered'] += 1
    
    accuracy = (correct_answers / len(questions) * 100) if len(questions) > 0 else 0
    
    time_spent = sum(a.get('time_spent', 0) for a in attempt.get('answers', []))
    
    await db.test_attempts.update_one(
        {"id": attempt_id},
        {"$set": {"status": TestStatus.SUBMITTED, "end_time": datetime.now(timezone.utc).isoformat(), "score": total_score}}
    )
    
    all_attempts = await db.test_attempts.find({"test_id": test['id'], "status": TestStatus.SUBMITTED}, {"_id": 0}).to_list(1000)
    sorted_attempts = sorted(all_attempts, key=lambda x: x.get('score', 0), reverse=True)
    rank = next((i + 1 for i, a in enumerate(sorted_attempts) if a['id'] == attempt_id), None)
    
    result_id = str(uuid.uuid4())
    result_doc = {
        "id": result_id,
        "attempt_id": attempt_id,
        "student_id": user['id'],
        "test_id": test['id'],
        "total_score": total_score,
        "total_questions": len(questions),
        "correct_answers": correct_answers,
        "wrong_answers": wrong_answers,
        "unanswered": unanswered,
        "accuracy": accuracy,
        "subject_scores": subject_scores,
        "time_spent": time_spent,
        "rank": rank,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.results.insert_one(result_doc)
    
    return {"message": "Test submitted successfully", "result_id": result_id, "score": total_score, "rank": rank}

@api_router.get("/test-attempts/ongoing")
async def get_ongoing_attempt(test_id: str, user: dict = Depends(require_role([UserRole.STUDENT]))):
    attempt = await db.test_attempts.find_one({"test_id": test_id, "student_id": user['id'], "status": TestStatus.ONGOING}, {"_id": 0})
    return attempt

# ==================== RESULTS ROUTES ====================

@api_router.get("/results/{result_id}", response_model=ResultResponse)
async def get_result(result_id: str, user: dict = Depends(get_current_user)):
    result = await db.results.find_one({"id": result_id}, {"_id": 0})
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")
    
    if user['role'] == UserRole.STUDENT and result['student_id'] != user['id']:
        raise HTTPException(status_code=403, detail="Access denied")
    
    student = await db.users.find_one({"id": result['student_id']}, {"_id": 0})
    test = await db.tests.find_one({"id": result['test_id']}, {"_id": 0})
    
    return ResultResponse(
        id=result['id'],
        attempt_id=result['attempt_id'],
        student_id=result['student_id'],
        student_name=student['name'] if student else "Unknown",
        test_id=result['test_id'],
        test_title=test['title'] if test else "Unknown",
        total_score=result['total_score'],
        total_questions=result['total_questions'],
        correct_answers=result['correct_answers'],
        wrong_answers=result['wrong_answers'],
        unanswered=result['unanswered'],
        accuracy=result['accuracy'],
        subject_scores=result['subject_scores'],
        time_spent=result['time_spent'],
        rank=result.get('rank'),
        created_at=result['created_at']
    )

@api_router.get("/results/test/{test_id}/detailed")
async def get_detailed_result(test_id: str, user: dict = Depends(get_current_user)):
    query = {"test_id": test_id}
    if user['role'] == UserRole.STUDENT:
        query['student_id'] = user['id']
    
    result = await db.results.find_one(query, {"_id": 0}, sort=[("created_at", -1)])
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")
    
    attempt = await db.test_attempts.find_one({"id": result['attempt_id']}, {"_id": 0})
    test = await db.tests.find_one({"id": test_id}, {"_id": 0})
    questions = await db.questions.find({"id": {"$in": test['question_ids']}}, {"_id": 0}).to_list(1000)
    
    question_analysis = []
    for question in questions:
        answer = next((a for a in attempt['answers'] if a['question_id'] == question['id']), None)
        question_analysis.append({
            "question_id": question['id'],
            "question_text": question['question_text'],
            "options": question['options'],
            "subject": question['subject'],
            "chapter": question['chapter'],
            "difficulty": question['difficulty'],
            "correct_option": question['correct_option'],
            "selected_option": answer['selected_option'] if answer else None,
            "is_correct": answer['selected_option'] == question['correct_option'] if answer and answer.get('selected_option') else False,
            "time_spent": answer['time_spent'] if answer else 0,
            "marked_for_review": answer['marked_for_review'] if answer else False
        })
    
    return {**result, "question_analysis": question_analysis}

@api_router.get("/results/student/history")
async def get_student_results(user: dict = Depends(require_role([UserRole.STUDENT]))):
    results = await db.results.find({"student_id": user['id']}, {"_id": 0}).to_list(1000)
    
    enriched = []
    for result in results:
        test = await db.tests.find_one({"id": result['test_id']}, {"_id": 0})
        enriched.append({**result, "test_title": test['title'] if test else "Unknown"})
    
    return enriched

# ==================== ANALYTICS ROUTES ====================

@api_router.get("/analytics/teacher/batch/{batch_id}")
async def get_batch_analytics(batch_id: str, user: dict = Depends(require_role([UserRole.TEACHER, UserRole.ADMIN]))):
    students = await db.users.find({"batch_id": batch_id, "role": UserRole.STUDENT}, {"_id": 0}).to_list(1000)
    student_ids = [s['id'] for s in students]
    
    results = await db.results.find({"student_id": {"$in": student_ids}}, {"_id": 0}).to_list(1000)
    
    if not results:
        return {"batch_id": batch_id, "student_count": len(students), "average_score": 0, "tests_attempted": 0}
    
    total_score = sum(r['total_score'] for r in results)
    average_score = total_score / len(results)
    
    return {
        "batch_id": batch_id,
        "student_count": len(students),
        "average_score": average_score,
        "tests_attempted": len(results)
    }

@api_router.get("/analytics/test/{test_id}")
async def get_test_analytics(test_id: str, user: dict = Depends(require_role([UserRole.TEACHER, UserRole.ADMIN]))):
    results = await db.results.find({"test_id": test_id}, {"_id": 0}).to_list(1000)
    
    if not results:
        return {"test_id": test_id, "attempts": 0, "average_score": 0}
    
    total_score = sum(r['total_score'] for r in results)
    average_score = total_score / len(results)
    
    return {
        "test_id": test_id,
        "attempts": len(results),
        "average_score": average_score,
        "highest_score": max(r['total_score'] for r in results),
        "lowest_score": min(r['total_score'] for r in results)
    }

@api_router.get("/users")
async def get_users(role: Optional[str] = None, user: dict = Depends(require_role([UserRole.ADMIN]))):
    query = {}
    if role:
        query['role'] = role
    
    users = await db.users.find(query, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
