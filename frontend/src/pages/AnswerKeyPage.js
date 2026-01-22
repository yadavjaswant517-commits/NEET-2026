import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth, API } from '../App';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Download, CheckCircle2, FileText } from 'lucide-react';
import { toast } from 'sonner';

const AnswerKeyPage = () => {
  const { testId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnswerKey();
  }, []);

  const fetchAnswerKey = async () => {
    try {
      const response = await axios.get(`${API}/tests/${testId}`);
      setTest(response.data);
    } catch (error) {
      console.error('Error fetching answer key:', error);
      toast.error('Failed to load answer key');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!test) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-heading font-bold mb-2">Test not found</h2>
          <Button onClick={() => navigate('/')}>Go to Dashboard</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted">
      <header className="bg-card border-b border-border print:hidden">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">Answer Key</h1>
            <p className="text-sm text-muted-foreground">{test.title}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/')} data-testid="back-btn">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <Button onClick={handlePrint} data-testid="download-answer-key-btn">
              <Download className="w-4 h-4 mr-2" />
              Download PDF
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        {/* Header section for print */}
        <div className="hidden print:block text-center mb-8">
          <h1 className="text-3xl font-heading font-bold mb-2">NEET Prep Pro</h1>
          <h2 className="text-2xl font-heading font-semibold mb-4">{test.title}</h2>
          <div className="text-sm text-muted-foreground">
            <p>Total Questions: {test.total_questions} | Total Marks: {test.total_marks} | Duration: {test.duration_mins} minutes</p>
            <p className="mt-2">Answer Key - For Reference Only</p>
          </div>
          <hr className="my-4" />
        </div>

        <Card className="border-border shadow-sm print:shadow-none print:border-0">
          <CardHeader className="print:pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="font-heading text-2xl">Answer Key</CardTitle>
                <CardDescription className="font-body mt-2">
                  Test: {test.title} | Questions: {test.total_questions} | Marks: {test.total_marks}
                </CardDescription>
              </div>
              <FileText className="w-12 h-12 text-primary opacity-20 print:hidden" />
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Quick reference table */}
            <div className="bg-success/5 border border-success/20 rounded-lg p-6">
              <h3 className="font-heading font-semibold text-lg mb-4 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-success" />
                Quick Reference
              </h3>
              <div className="grid grid-cols-5 md:grid-cols-10 gap-2">
                {test.questions && test.questions.map((question, idx) => (
                  <div
                    key={question.id}
                    className="text-center p-2 bg-card border border-border rounded"
                    data-testid={`quick-answer-${idx + 1}`}
                  >
                    <div className="text-xs text-muted-foreground">{idx + 1}</div>
                    <div className="text-lg font-bold text-success">{question.correct_option}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Detailed answer key */}
            <div>
              <h3 className="font-heading font-semibold text-lg mb-4">Detailed Answer Key</h3>
              <div className="space-y-4">
                {test.questions && test.questions.map((question, idx) => (
                  <div
                    key={question.id}
                    className="p-5 bg-card border border-border rounded-lg print:break-inside-avoid"
                    data-testid={`answer-key-question-${idx + 1}`}
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center font-bold text-primary">
                        {idx + 1}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline">{question.subject}</Badge>
                          <Badge variant="outline">{question.chapter}</Badge>
                          <Badge variant="outline">{question.difficulty}</Badge>
                          <span className="text-xs text-muted-foreground ml-auto">
                            +{question.marks} | -{question.negative_marks}
                          </span>
                        </div>
                        
                        <p className="text-base font-exam leading-relaxed mb-3">{question.question_text}</p>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
                          {question.options.map((option) => {
                            const isCorrect = option.label === question.correct_option;
                            return (
                              <div
                                key={option.label}
                                className={`p-2 rounded border-2 ${
                                  isCorrect
                                    ? 'border-success bg-success/10'
                                    : 'border-border bg-muted/50'
                                }`}
                              >
                                <div className="flex items-start gap-2">
                                  <div
                                    className={`flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-semibold ${
                                      isCorrect
                                        ? 'border-success bg-success text-white'
                                        : 'border-muted-foreground'
                                    }`}
                                  >
                                    {option.label}
                                  </div>
                                  <span className="text-sm flex-1">{option.text}</span>
                                  {isCorrect && (
                                    <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        
                        <div className="flex items-center gap-2 text-sm">
                          <div className="px-3 py-1 bg-success/10 border border-success/20 rounded-full">
                            <span className="font-semibold text-success">Correct Answer: {question.correct_option}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Footer for print */}
        <div className="hidden print:block text-center text-sm text-muted-foreground mt-8">
          <p>This answer key is confidential and for authorized use only.</p>
          <p className="mt-2">© NEET Prep Pro - {new Date().getFullYear()}</p>
        </div>
      </main>

      <style>{`
        @media print {
          body {
            background: white;
          }
          .print\\:hidden {
            display: none !important;
          }
          .print\\:block {
            display: block !important;
          }
          .print\\:shadow-none {
            box-shadow: none !important;
          }
          .print\\:border-0 {
            border: 0 !important;
          }
          .print\\:break-inside-avoid {
            break-inside: avoid;
          }
        }
      `}</style>
    </div>
  );
};

export default AnswerKeyPage;
