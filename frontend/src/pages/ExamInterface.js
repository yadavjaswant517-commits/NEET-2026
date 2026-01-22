import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth, API } from '../App';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Clock, Flag, ChevronLeft, ChevronRight, Send } from 'lucide-react';
import { toast } from 'sonner';

const ExamInterface = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [test, setTest] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [markedForReview, setMarkedForReview] = useState(new Set());
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [questionStartTime, setQuestionStartTime] = useState(Date.now());
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    loadTest();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (test && attempt) {
      const startTime = new Date(attempt.start_time).getTime();
      const duration = test.duration_mins * 60 * 1000;
      const endTime = startTime + duration;
      
      timerRef.current = setInterval(() => {
        const now = Date.now();
        const remaining = Math.max(0, endTime - now);
        setTimeRemaining(remaining);
        
        if (remaining === 0) {
          handleAutoSubmit();
        }
      }, 1000);
    }
  }, [test, attempt]);

  const loadTest = async () => {
    try {
      const [testRes, attemptRes] = await Promise.all([
        axios.get(`${API}/tests/${testId}`),
        axios.get(`${API}/test-attempts/ongoing?test_id=${testId}`)
      ]);
      
      setTest(testRes.data);
      
      if (attemptRes.data) {
        setAttempt(attemptRes.data);
        const savedAnswers = {};
        const marked = new Set();
        attemptRes.data.answers.forEach(ans => {
          savedAnswers[ans.question_id] = ans.selected_option;
          if (ans.marked_for_review) {
            marked.add(ans.question_id);
          }
        });
        setAnswers(savedAnswers);
        setMarkedForReview(marked);
      } else {
        const startRes = await axios.post(`${API}/test-attempts/start`, { test_id: testId });
        setAttempt(startRes.data);
      }
    } catch (error) {
      console.error('Error loading test:', error);
      toast.error('Failed to load test');
      navigate('/tests');
    }
  };

  const saveAnswer = async (questionId, selectedOption, marked = false) => {
    if (!attempt) return;
    
    const timeSpent = Math.floor((Date.now() - questionStartTime) / 1000);
    
    try {
      await axios.post(`${API}/test-attempts/${attempt.id}/answer`, {
        question_id: questionId,
        selected_option: selectedOption,
        marked_for_review: marked,
        time_spent: timeSpent
      });
    } catch (error) {
      console.error('Error saving answer:', error);
    }
  };

  const handleOptionSelect = (option) => {
    const question = test.questions[currentQuestionIndex];
    const newAnswers = { ...answers, [question.id]: option };
    setAnswers(newAnswers);
    saveAnswer(question.id, option, markedForReview.has(question.id));
  };

  const toggleMarkForReview = () => {
    const question = test.questions[currentQuestionIndex];
    const newMarked = new Set(markedForReview);
    
    if (newMarked.has(question.id)) {
      newMarked.delete(question.id);
    } else {
      newMarked.add(question.id);
    }
    
    setMarkedForReview(newMarked);
    saveAnswer(question.id, answers[question.id] || null, newMarked.has(question.id));
  };

  const goToQuestion = (index) => {
    setCurrentQuestionIndex(index);
    setQuestionStartTime(Date.now());
  };

  const handleNext = () => {
    if (currentQuestionIndex < test.questions.length - 1) {
      goToQuestion(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      goToQuestion(currentQuestionIndex - 1);
    }
  };

  const handleAutoSubmit = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    await submitTest();
  };

  const submitTest = async () => {
    if (submitting) return;
    setSubmitting(true);
    
    try {
      const response = await axios.post(`${API}/test-attempts/${attempt.id}/submit`);
      toast.success('Test submitted successfully!');
      navigate(`/result/${response.data.result_id}`);
    } catch (error) {
      console.error('Error submitting test:', error);
      toast.error('Failed to submit test');
      setSubmitting(false);
    }
  };

  const formatTime = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const getQuestionStatus = (question) => {
    const answered = answers[question.id] !== undefined;
    const marked = markedForReview.has(question.id);
    
    if (answered && marked) return 'marked';
    if (answered) return 'answered';
    if (marked) return 'marked';
    return 'not-visited';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'answered':
        return 'bg-success text-white';
      case 'marked':
        return 'bg-warning text-white';
      case 'not-visited':
        return 'bg-secondary text-secondary-foreground';
      default:
        return 'bg-secondary text-secondary-foreground';
    }
  };

  const answeredCount = Object.keys(answers).length;
  const markedCount = markedForReview.size;
  const notAnswered = test?.questions.length - answeredCount || 0;

  if (!test || !attempt) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const currentQuestion = test.questions[currentQuestionIndex];

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-heading font-bold text-foreground">{test.title}</h1>
            <p className="text-xs text-muted-foreground">Question {currentQuestionIndex + 1} of {test.questions.length}</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Clock className={`w-5 h-5 ${timeRemaining < 300000 ? 'text-destructive' : 'text-primary'}`} />
              <span className={`text-xl font-mono font-bold ${timeRemaining < 300000 ? 'text-destructive' : 'text-foreground'}`} data-testid="exam-timer">
                {formatTime(timeRemaining)}
              </span>
            </div>
            <Button
              variant="destructive"
              onClick={() => setShowSubmitDialog(true)}
              data-testid="submit-exam-btn"
            >
              <Send className="w-4 h-4 mr-2" />
              Submit
            </Button>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-80px)]">
        <div className="lg:col-span-8 p-6 overflow-y-auto">
          <Card className="border-border shadow-sm" data-testid="question-card">
            <CardContent className="p-8">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <Badge className="mb-2">{currentQuestion.subject}</Badge>
                  <div className="text-sm text-muted-foreground">Marks: +{currentQuestion.marks} | -{currentQuestion.negative_marks}</div>
                </div>
              </div>

              <div className="text-lg md:text-xl font-exam leading-relaxed mb-6" data-testid="question-text">
                {currentQuestion.question_text}
              </div>

              <div className="space-y-3">
                {currentQuestion.options.map(option => (
                  <button
                    key={option.label}
                    className={`w-full text-left p-4 rounded-lg border transition-all ${
                      answers[currentQuestion.id] === option.label
                        ? 'border-primary bg-primary/10'
                        : 'border-border bg-card hover:bg-accent'
                    }`}
                    onClick={() => handleOptionSelect(option.label)}
                    data-testid={`option-${option.label}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`flex-shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center font-semibold ${
                        answers[currentQuestion.id] === option.label
                          ? 'border-primary bg-primary text-white'
                          : 'border-border'
                      }`}>
                        {option.label}
                      </div>
                      <div className="flex-1 font-body">{option.text}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3 mt-8 pt-6 border-t border-border">
                <Button
                  variant="outline"
                  onClick={toggleMarkForReview}
                  data-testid="mark-for-review-btn"
                  className={markedForReview.has(currentQuestion.id) ? 'border-warning text-warning' : ''}
                >
                  <Flag className="w-4 h-4 mr-2" />
                  {markedForReview.has(currentQuestion.id) ? 'Unmark' : 'Mark for Review'}
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="flex items-center justify-between mt-6">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentQuestionIndex === 0}
              data-testid="previous-question-btn"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>
            <Button
              onClick={handleNext}
              disabled={currentQuestionIndex === test.questions.length - 1}
              data-testid="next-question-btn"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>

        <div className="lg:col-span-4 bg-muted border-l border-border p-6 overflow-y-auto" data-testid="question-palette">
          <div className="sticky top-0">
            <h3 className="font-heading font-semibold mb-4">Question Palette</h3>
            
            <div className="grid grid-cols-2 gap-2 mb-6 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-success"></div>
                <span>Answered ({answeredCount})</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-warning"></div>
                <span>Marked ({markedCount})</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-secondary border border-border"></div>
                <span>Not Answered ({notAnswered})</span>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {test.questions.map((question, index) => {
                const status = getQuestionStatus(question);
                return (
                  <button
                    key={question.id}
                    onClick={() => goToQuestion(index)}
                    className={`h-10 w-10 flex items-center justify-center rounded-full text-sm font-medium border transition-all hover:scale-105 ${
                      index === currentQuestionIndex ? 'ring-2 ring-primary' : ''
                    } ${getStatusColor(status)}`}
                    data-testid={`palette-question-${index + 1}`}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <AlertDialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit Test?</AlertDialogTitle>
            <AlertDialogDescription>
              <div className="space-y-2 my-4">
                <p>Are you sure you want to submit? You cannot change your answers after submission.</p>
                <div className="bg-muted p-4 rounded-lg space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Answered:</span>
                    <span className="font-semibold">{answeredCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Not Answered:</span>
                    <span className="font-semibold">{notAnswered}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Marked for Review:</span>
                    <span className="font-semibold">{markedCount}</span>
                  </div>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting} data-testid="cancel-submit-btn">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={submitTest}
              disabled={submitting}
              data-testid="confirm-submit-btn"
            >
              {submitting ? 'Submitting...' : 'Submit Test'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ExamInterface;

function Badge({ children, className = '' }) {
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary ${className}`}>{children}</span>;
}
