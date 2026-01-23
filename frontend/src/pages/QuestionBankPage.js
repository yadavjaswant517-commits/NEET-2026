import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth, API } from '../App';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Upload, Plus, FileText } from 'lucide-react';
import { toast } from 'sonner';

const QuestionBankPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const pdfQuestionsRef = useRef(null);
  const pdfAnswerKeyRef = useRef(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(false);
  const [pdfUploadProgress, setPdfUploadProgress] = useState(false);
  const [questionsPdfFile, setQuestionsPdfFile] = useState(null);
  const [answerKeyPdfFile, setAnswerKeyPdfFile] = useState(null);

  const [questionForm, setQuestionForm] = useState({
    question_text: '',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_option: 'A',
    subject: 'Physics',
    chapter: '',
    difficulty: 'Medium',
    marks: 4,
    negative_marks: 1
  });

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    try {
      const response = await axios.get(`${API}/questions`);
      setQuestions(response.data);
    } catch (error) {
      console.error('Error fetching questions:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        question_text: questionForm.question_text,
        options: [
          { text: questionForm.option_a, label: 'A' },
          { text: questionForm.option_b, label: 'B' },
          { text: questionForm.option_c, label: 'C' },
          { text: questionForm.option_d, label: 'D' }
        ],
        correct_option: questionForm.correct_option,
        subject: questionForm.subject,
        chapter: questionForm.chapter,
        difficulty: questionForm.difficulty,
        marks: parseInt(questionForm.marks),
        negative_marks: parseInt(questionForm.negative_marks)
      };

      await axios.post(`${API}/questions`, payload);
      toast.success('Question added successfully!');
      setQuestionForm({
        question_text: '',
        option_a: '',
        option_b: '',
        option_c: '',
        option_d: '',
        correct_option: 'A',
        subject: 'Physics',
        chapter: '',
        difficulty: 'Medium',
        marks: 4,
        negative_marks: 1
      });
      fetchQuestions();
    } catch (error) {
      console.error('Error adding question:', error);
      toast.error('Failed to add question');
    } finally {
      setLoading(false);
    }
  };

  const handlePdfUpload = async () => {
    if (!questionsPdfFile || !answerKeyPdfFile) {
      toast.error('Please select both Questions PDF and Answer Key PDF');
      return;
    }

    setPdfUploadProgress(true);
    const formData = new FormData();
    formData.append('questions_file', questionsPdfFile);
    formData.append('answer_key_file', answerKeyPdfFile);

    try {
      toast.info('Processing PDFs... This may take a moment');
      const response = await axios.post(`${API}/questions/upload-pdf`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(response.data.message);
      fetchQuestions();
      setQuestionsPdfFile(null);
      setAnswerKeyPdfFile(null);
      if (pdfQuestionsRef.current) pdfQuestionsRef.current.value = '';
      if (pdfAnswerKeyRef.current) pdfAnswerKeyRef.current.value = '';
    } catch (error) {
      console.error('Error uploading PDFs:', error);
      toast.error(error.response?.data?.detail || 'Failed to upload PDFs');
    } finally {
      setPdfUploadProgress(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      toast.error('Please upload a CSV file');
      return;
    }

    setUploadProgress(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(`${API}/questions/upload-csv`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(response.data.message);
      fetchQuestions();
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Error uploading CSV:', error);
      toast.error('Failed to upload CSV');
    } finally {
      setUploadProgress(false);
    }
  };

  const downloadSampleCSV = () => {
    const csvContent = `question_text,option_a,option_b,option_c,option_d,correct_option,subject,chapter,difficulty,marks,negative_marks
"What is the SI unit of force?","Newton","Joule","Watt","Pascal","A","Physics","Mechanics","Easy",4,1
"Which organelle is known as the powerhouse of the cell?","Nucleus","Mitochondria","Ribosome","Chloroplast","B","Botany","Cell Biology","Easy",4,1
`;
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_questions.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const subjects = ['Physics', 'Chemistry', 'Botany', 'Zoology'];
  const difficulties = ['Easy', 'Medium', 'Hard'];

  return (
    <div className="min-h-screen bg-muted">
      <header className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">Question Bank</h1>
            <p className="text-sm text-muted-foreground">Manage your question repository</p>
          </div>
          <Button variant="outline" onClick={() => navigate('/')} data-testid="back-btn">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <Tabs defaultValue="add" className="space-y-6">
          <TabsList>
            <TabsTrigger value="add" data-testid="add-question-tab">Add Question</TabsTrigger>
            <TabsTrigger value="upload" data-testid="upload-csv-tab">Upload CSV</TabsTrigger>
            <TabsTrigger value="pdf" data-testid="upload-pdf-tab">Upload PDF</TabsTrigger>
            <TabsTrigger value="view" data-testid="view-questions-tab">View Questions</TabsTrigger>
          </TabsList>

          <TabsContent value="add">
            <Card className="border-border shadow-sm">
              <CardHeader>
                <CardTitle className="font-heading">Add New Question</CardTitle>
                <CardDescription>Create a single question manually</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="question-text">Question Text *</Label>
                    <Textarea
                      id="question-text"
                      placeholder="Enter the question"
                      value={questionForm.question_text}
                      onChange={(e) => setQuestionForm({ ...questionForm, question_text: e.target.value })}
                      rows={4}
                      required
                      data-testid="question-text-input"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="option-a">Option A *</Label>
                      <Input
                        id="option-a"
                        value={questionForm.option_a}
                        onChange={(e) => setQuestionForm({ ...questionForm, option_a: e.target.value })}
                        required
                        data-testid="option-a-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="option-b">Option B *</Label>
                      <Input
                        id="option-b"
                        value={questionForm.option_b}
                        onChange={(e) => setQuestionForm({ ...questionForm, option_b: e.target.value })}
                        required
                        data-testid="option-b-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="option-c">Option C *</Label>
                      <Input
                        id="option-c"
                        value={questionForm.option_c}
                        onChange={(e) => setQuestionForm({ ...questionForm, option_c: e.target.value })}
                        required
                        data-testid="option-c-input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="option-d">Option D *</Label>
                      <Input
                        id="option-d"
                        value={questionForm.option_d}
                        onChange={(e) => setQuestionForm({ ...questionForm, option_d: e.target.value })}
                        required
                        data-testid="option-d-input"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="correct-option">Correct Option *</Label>
                      <Select
                        value={questionForm.correct_option}
                        onValueChange={(value) => setQuestionForm({ ...questionForm, correct_option: value })}
                      >
                        <SelectTrigger data-testid="correct-option-select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="A">A</SelectItem>
                          <SelectItem value="B">B</SelectItem>
                          <SelectItem value="C">C</SelectItem>
                          <SelectItem value="D">D</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="subject">Subject *</Label>
                      <Select
                        value={questionForm.subject}
                        onValueChange={(value) => setQuestionForm({ ...questionForm, subject: value })}
                      >
                        <SelectTrigger data-testid="subject-select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {subjects.map(subject => (
                            <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="difficulty">Difficulty *</Label>
                      <Select
                        value={questionForm.difficulty}
                        onValueChange={(value) => setQuestionForm({ ...questionForm, difficulty: value })}
                      >
                        <SelectTrigger data-testid="difficulty-select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {difficulties.map(diff => (
                            <SelectItem key={diff} value={diff}>{diff}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="chapter">Chapter *</Label>
                      <Input
                        id="chapter"
                        placeholder="e.g., Mechanics, Organic Chemistry"
                        value={questionForm.chapter}
                        onChange={(e) => setQuestionForm({ ...questionForm, chapter: e.target.value })}
                        required
                        data-testid="chapter-input"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="marks">Marks *</Label>
                      <Input
                        id="marks"
                        type="number"
                        min="1"
                        value={questionForm.marks}
                        onChange={(e) => setQuestionForm({ ...questionForm, marks: e.target.value })}
                        required
                        data-testid="marks-input"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="negative-marks">Negative Marks *</Label>
                      <Input
                        id="negative-marks"
                        type="number"
                        min="0"
                        value={questionForm.negative_marks}
                        onChange={(e) => setQuestionForm({ ...questionForm, negative_marks: e.target.value })}
                        required
                        data-testid="negative-marks-input"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" disabled={loading} data-testid="add-question-btn">
                      <Plus className="w-4 h-4 mr-2" />
                      {loading ? 'Adding...' : 'Add Question'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="upload">
            <Card className="border-border shadow-sm">
              <CardHeader>
                <CardTitle className="font-heading">Upload Questions via CSV</CardTitle>
                <CardDescription>Bulk upload questions from a CSV file</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-muted p-4 rounded-lg border border-border">
                  <h4 className="font-semibold text-sm mb-2">CSV Format Required:</h4>
                  <code className="text-xs font-mono block bg-card p-2 rounded">
                    question_text,option_a,option_b,option_c,option_d,correct_option,subject,chapter,difficulty,marks,negative_marks
                  </code>
                  <Button
                    variant="link"
                    className="mt-2 p-0 h-auto"
                    onClick={downloadSampleCSV}
                    data-testid="download-sample-btn"
                  >
                    Download Sample CSV
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="csv-upload">Upload CSV File</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="csv-upload"
                      type="file"
                      accept=".csv"
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      disabled={uploadProgress}
                      data-testid="csv-upload-input"
                    />
                    {uploadProgress && (
                      <div className="text-sm text-muted-foreground">Uploading...</div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pdf">
            <Card className="border-border shadow-sm">
              <CardHeader>
                <CardTitle className="font-heading">Upload Questions from PDF</CardTitle>
                <CardDescription>AI-powered extraction from PDF question papers</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-primary/5 p-4 rounded-lg border border-primary/20">
                  <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    How it works:
                  </h4>
                  <ul className="text-xs space-y-1 text-muted-foreground ml-6 list-disc">
                    <li>Upload TWO separate PDFs: Questions PDF and Answer Key PDF</li>
                    <li>AI will match questions with their correct answers</li>
                    <li>Questions are automatically extracted and added to your question bank</li>
                    <li>Works best with clearly formatted question papers</li>
                  </ul>
                </div>

                <div className="bg-warning/5 border border-warning/20 rounded-lg p-4">
                  <h4 className="font-semibold text-sm mb-2">📋 Requirements:</h4>
                  <ul className="text-xs space-y-1 text-muted-foreground ml-6 list-disc">
                    <li>Both PDFs must contain readable text (not scanned images)</li>
                    <li>Questions PDF: Contains questions with 4 options (A, B, C, D)</li>
                    <li>Answer Key PDF: Contains correct answers (Q1: A, Q2: C, etc.)</li>
                    <li>Better results with properly formatted papers</li>
                  </ul>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="pdf-questions">Questions PDF *</Label>
                    <Input
                      id="pdf-questions"
                      type="file"
                      accept=".pdf"
                      ref={pdfQuestionsRef}
                      onChange={(e) => setQuestionsPdfFile(e.target.files[0])}
                      disabled={pdfUploadProgress}
                      data-testid="pdf-questions-input"
                    />
                    {questionsPdfFile && (
                      <p className="text-xs text-success">✓ {questionsPdfFile.name}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="pdf-answer-key">Answer Key PDF *</Label>
                    <Input
                      id="pdf-answer-key"
                      type="file"
                      accept=".pdf"
                      ref={pdfAnswerKeyRef}
                      onChange={(e) => setAnswerKeyPdfFile(e.target.files[0])}
                      disabled={pdfUploadProgress}
                      data-testid="pdf-answer-key-input"
                    />
                    {answerKeyPdfFile && (
                      <p className="text-xs text-success">✓ {answerKeyPdfFile.name}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    ⚡ Powered by AI - Processing may take 10-30 seconds
                  </p>
                  <Button
                    onClick={handlePdfUpload}
                    disabled={pdfUploadProgress || !questionsPdfFile || !answerKeyPdfFile}
                    data-testid="upload-pdf-btn"
                  >
                    {pdfUploadProgress ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Processing...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Upload & Extract
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="view">
            <Card className="border-border shadow-sm">
              <CardHeader>
                <CardTitle className="font-heading">Question Bank</CardTitle>
                <CardDescription>Total questions: {questions.length}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {questions.map((question, idx) => (
                    <div key={question.id} className="p-4 bg-muted rounded-lg border border-border" data-testid={`question-item-${idx}`}>
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded">{question.subject}</span>
                          <span className="text-xs text-muted-foreground">{question.chapter}</span>
                          <span className="text-xs text-muted-foreground">{question.difficulty}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">+{question.marks} / -{question.negative_marks}</div>
                      </div>
                      <div className="text-sm font-body mb-2">{question.question_text}</div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {question.options.map(opt => (
                          <div key={opt.label} className={`p-2 rounded ${opt.label === question.correct_option ? 'bg-success/10 text-success border border-success' : 'bg-card'}`}>
                            <span className="font-semibold">{opt.label}.</span> {opt.text}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {questions.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground">
                    <FileText className="w-16 h-16 mx-auto mb-4 opacity-30" />
                    <p>No questions in the bank yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default QuestionBankPage;
