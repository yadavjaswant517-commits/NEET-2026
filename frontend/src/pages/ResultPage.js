import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth, API } from '../App';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trophy, TrendingUp, Clock, Target, CheckCircle2, XCircle, Circle, Flag, ArrowLeft, Download } from 'lucide-react';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts';

const ResultPage = () => {
  const { resultId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const [detailedResult, setDetailedResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchResult();
  }, []);

  const fetchResult = async () => {
    try {
      const resultRes = await axios.get(`${API}/results/${resultId}`);
      setResult(resultRes.data);
      
      // Fetch detailed result using test_id from the result
      if (resultRes.data.test_id) {
        try {
          const detailedRes = await axios.get(`${API}/results/test/${resultRes.data.test_id}/detailed`);
          setDetailedResult(detailedRes.data);
        } catch (error) {
          console.error('Error fetching detailed result:', error);
        }
      }
    } catch (error) {
      console.error('Error fetching result:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-heading font-bold mb-2">Result not found</h2>
          <Button onClick={() => navigate('/')}>Go to Dashboard</Button>
        </div>
      </div>
    );
  }

  const subjectData = Object.entries(result.subject_scores).map(([subject, data]) => ({
    subject: subject.substring(0, 10),
    score: data.score,
    total: data.total
  }));

  const difficultyAnalysis = detailedResult?.question_analysis.reduce((acc, q) => {
    if (!acc[q.difficulty]) {
      acc[q.difficulty] = { correct: 0, total: 0 };
    }
    acc[q.difficulty].total++;
    if (q.is_correct) acc[q.difficulty].correct++;
    return acc;
  }, {}) || {};

  const difficultyData = Object.entries(difficultyAnalysis).map(([difficulty, data]) => ({
    difficulty,
    accuracy: data.total > 0 ? (data.correct / data.total * 100).toFixed(1) : 0
  }));

  const chapterAnalysis = detailedResult?.question_analysis.reduce((acc, q) => {
    if (!acc[q.chapter]) {
      acc[q.chapter] = { correct: 0, total: 0 };
    }
    acc[q.chapter].total++;
    if (q.is_correct) acc[q.chapter].correct++;
    return acc;
  }, {}) || {};

  const weakChapters = Object.entries(chapterAnalysis)
    .map(([chapter, data]) => ({
      chapter,
      accuracy: data.total > 0 ? (data.correct / data.total * 100) : 0
    }))
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 5);

  const strongChapters = Object.entries(chapterAnalysis)
    .map(([chapter, data]) => ({
      chapter,
      accuracy: data.total > 0 ? (data.correct / data.total * 100) : 0
    }))
    .filter(c => c.accuracy > 0)
    .sort((a, b) => b.accuracy - a.accuracy)
    .slice(0, 5);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  return (
    <div className="min-h-screen bg-muted">
      <header className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">Test Result</h1>
            <p className="text-sm text-muted-foreground">{result.test_title}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/')} data-testid="back-to-dashboard-btn">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            <Button variant="outline" onClick={() => window.print()} data-testid="download-result-btn">
              <Download className="w-4 h-4 mr-2" />
              Download PDF
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-border shadow-sm" data-testid="total-score-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Total Score</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-heading font-bold text-success">{result.total_score}</div>
              <p className="text-xs text-muted-foreground mt-1">out of {result.total_questions * 4}</p>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="accuracy-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Accuracy</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-heading font-bold text-primary">{result.accuracy.toFixed(1)}%</div>
              <p className="text-xs text-muted-foreground mt-1">{result.correct_answers}/{result.total_questions} correct</p>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="rank-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Batch Rank</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-heading font-bold text-warning">{result.rank || '-'}</div>
              <p className="text-xs text-muted-foreground mt-1">in your batch</p>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="time-spent-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Time Spent</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-heading font-bold text-foreground">{Math.floor(result.time_spent / 60)}</div>
              <p className="text-xs text-muted-foreground mt-1">minutes</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-border shadow-sm" data-testid="correct-answers-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-success/10 rounded-full">
                  <CheckCircle2 className="w-8 h-8 text-success" />
                </div>
                <div>
                  <div className="text-3xl font-heading font-bold text-success">{result.correct_answers}</div>
                  <p className="text-sm text-muted-foreground">Correct Answers</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="wrong-answers-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-destructive/10 rounded-full">
                  <XCircle className="w-8 h-8 text-destructive" />
                </div>
                <div>
                  <div className="text-3xl font-heading font-bold text-destructive">{result.wrong_answers}</div>
                  <p className="text-sm text-muted-foreground">Wrong Answers</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="unanswered-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-warning/10 rounded-full">
                  <Circle className="w-8 h-8 text-warning" />
                </div>
                <div>
                  <div className="text-3xl font-heading font-bold text-warning">{result.unanswered}</div>
                  <p className="text-sm text-muted-foreground">Unanswered</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-border shadow-sm" data-testid="subject-analysis-card">
            <CardHeader>
              <CardTitle className="font-heading">Subject-wise Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={subjectData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="subject" stroke="hsl(var(--muted-foreground))" />
                  <YAxis stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="score" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="difficulty-analysis-card">
            <CardHeader>
              <CardTitle className="font-heading">Difficulty-wise Accuracy</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={difficultyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="difficulty" stroke="hsl(var(--muted-foreground))" />
                  <YAxis stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="accuracy" fill="hsl(var(--success))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-border shadow-sm" data-testid="weak-chapters-card">
            <CardHeader>
              <CardTitle className="font-heading text-destructive">Weak Chapters (Need Improvement)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {weakChapters.map((chapter, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <span className="text-sm font-body">{chapter.chapter}</span>
                  <span className="text-sm font-semibold text-destructive">{chapter.accuracy.toFixed(0)}%</span>
                </div>
              ))}
              {weakChapters.length === 0 && (
                <p className="text-center text-muted-foreground py-4">No weak areas identified</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="strong-chapters-card">
            <CardHeader>
              <CardTitle className="font-heading text-success">Strong Chapters</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {strongChapters.map((chapter, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <span className="text-sm font-body">{chapter.chapter}</span>
                  <span className="text-sm font-semibold text-success">{chapter.accuracy.toFixed(0)}%</span>
                </div>
              ))}
              {strongChapters.length === 0 && (
                <p className="text-center text-muted-foreground py-4">No data available</p>
              )}
            </CardContent>
          </Card>
        </div>

        {detailedResult && (
          <Card className="border-border shadow-sm" data-testid="question-analysis-card">
            <CardHeader>
              <CardTitle className="font-heading">Question-by-Question Analysis</CardTitle>
              <CardDescription>Review your answers and learn from mistakes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {detailedResult.question_analysis.map((q, idx) => (
                <div key={q.question_id} className="p-6 bg-muted rounded-xl border border-border">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 flex items-center justify-center rounded-full font-semibold text-lg ${
                        q.is_correct ? 'bg-success text-white' : q.selected_option ? 'bg-destructive text-white' : 'bg-warning text-white'
                      }`}>
                        {idx + 1}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge>{q.subject}</Badge>
                          <Badge variant="outline">{q.difficulty}</Badge>
                          <Badge variant={q.is_correct ? 'default' : q.selected_option ? 'destructive' : 'secondary'}>
                            {q.is_correct ? '✓ Correct' : q.selected_option ? '✗ Wrong' : 'Not Answered'}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{q.chapter}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">Time: {formatTime(q.time_spent)}</div>
                      {q.marked_for_review && (
                        <Badge variant="outline" className="mt-1">
                          <Flag className="w-3 h-3 mr-1" />
                          Marked
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-base font-exam leading-relaxed mb-4 text-foreground">
                    {q.question_text}
                  </div>
                  
                  <div className="space-y-2">
                    {q.options && q.options.map(option => {
                      const isSelected = option.label === q.selected_option;
                      const isCorrect = option.label === q.correct_option;
                      
                      return (
                        <div
                          key={option.label}
                          className={`p-3 rounded-lg border-2 transition-all ${
                            isCorrect 
                              ? 'border-success bg-success/10' 
                              : isSelected 
                                ? 'border-destructive bg-destructive/10' 
                                : 'border-border bg-card'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`flex-shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center font-semibold text-sm ${
                              isCorrect 
                                ? 'border-success bg-success text-white' 
                                : isSelected 
                                  ? 'border-destructive bg-destructive text-white' 
                                  : 'border-muted-foreground'
                            }`}>
                              {option.label}
                            </div>
                            <div className="flex-1 flex items-center justify-between">
                              <div className="flex-1">
                                <span className="text-sm font-body">{option.text}</span>
                                {isCorrect && (
                                  <div className="flex items-center gap-1 mt-1">
                                    <CheckCircle2 className="w-4 h-4 text-success" />
                                    <span className="text-xs font-semibold text-success">CORRECT ANSWER</span>
                                  </div>
                                )}
                                {isSelected && !isCorrect && (
                                  <div className="flex items-center gap-1 mt-1">
                                    <XCircle className="w-4 h-4 text-destructive" />
                                    <span className="text-xs font-semibold text-destructive">YOUR ANSWER</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  <div className="mt-4 p-3 bg-success/10 border-l-4 border-success rounded-lg">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
                      <div className="text-sm">
                        <span className="font-semibold text-success">Correct Answer: {q.correct_option}</span>
                        {q.selected_option && !q.is_correct && (
                          <span className="text-muted-foreground"> • You selected: <span className="font-semibold text-destructive">{q.selected_option}</span></span>
                        )}
                        {!q.selected_option && (
                          <span className="text-muted-foreground"> • You did not answer this question</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card className="border-border shadow-sm bg-primary/5" data-testid="recommendation-card">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <TrendingUp className="w-8 h-8 text-primary flex-shrink-0" />
              <div>
                <h3 className="font-heading font-semibold text-lg mb-2">Recommendations</h3>
                <ul className="space-y-2 text-sm font-body text-muted-foreground">
                  {result.accuracy < 60 && <li>• Focus on understanding concepts rather than memorization</li>}
                  {weakChapters.length > 0 && <li>• Prioritize revision of weak chapters: {weakChapters.slice(0, 3).map(c => c.chapter).join(', ')}</li>}
                  {result.wrong_answers > result.unanswered && <li>• Work on accuracy - attempt fewer questions with more confidence</li>}
                  {result.unanswered > 10 && <li>• Improve time management to attempt all questions</li>}
                  <li>• Practice more mock tests to improve performance</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default ResultPage;
