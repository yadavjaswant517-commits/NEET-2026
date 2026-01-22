import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth, API } from '../App';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Calendar, Clock, Trophy, TrendingUp, BookOpen, Target, LogOut } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

const StudentDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [tests, setTests] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [testsRes, resultsRes] = await Promise.all([
        axios.get(`${API}/tests`),
        axios.get(`${API}/results/student/history`)
      ]);
      setTests(testsRes.data);
      setResults(resultsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const upcomingTests = tests.filter(test => {
    const hasAttempt = results.some(r => r.test_id === test.id);
    return !hasAttempt;
  }).slice(0, 3);

  const recentResults = results.slice(0, 3);

  const performanceData = results.slice(-5).map(r => ({
    name: r.test_title.substring(0, 15),
    score: r.total_score,
    accuracy: r.accuracy
  }));

  const avgScore = results.length > 0 ? (results.reduce((acc, r) => acc + r.total_score, 0) / results.length).toFixed(1) : 0;
  const avgAccuracy = results.length > 0 ? (results.reduce((acc, r) => acc + r.accuracy, 0) / results.length).toFixed(1) : 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted">
      <header className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">NEET Prep Pro</h1>
            <p className="text-sm text-muted-foreground">Welcome back, {user.name}</p>
          </div>
          <Button variant="ghost" onClick={logout} data-testid="logout-btn">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-border shadow-sm" data-testid="tests-attempted-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-body">Tests Attempted</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-heading font-bold text-foreground">{results.length}</div>
              <p className="text-xs text-muted-foreground mt-1">{upcomingTests.length} upcoming</p>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="avg-score-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-body">Average Score</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-heading font-bold text-success">{avgScore}</div>
              <p className="text-xs text-muted-foreground mt-1">out of 720</p>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="avg-accuracy-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-body">Accuracy</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-heading font-bold text-primary">{avgAccuracy}%</div>
              <Progress value={parseFloat(avgAccuracy)} className="mt-2" />
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="best-rank-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-body">Best Rank</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-heading font-bold text-warning">
                {results.length > 0 ? Math.min(...results.map(r => r.rank || 999)) : '-'}
              </div>
              <p className="text-xs text-muted-foreground mt-1">in batch</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-8 border-border shadow-sm" data-testid="performance-chart">
            <CardHeader>
              <CardTitle className="font-heading">Performance Trend</CardTitle>
              <CardDescription className="font-body">Your score progression over recent tests</CardDescription>
            </CardHeader>
            <CardContent>
              {performanceData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={performanceData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Line type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <TrendingUp className="w-12 h-12 mx-auto mb-2 opacity-30" />
                    <p>No performance data yet</p>
                    <p className="text-sm">Take tests to see your progress</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-4 border-border shadow-sm" data-testid="upcoming-tests-card">
            <CardHeader>
              <CardTitle className="font-heading">Upcoming Tests</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {upcomingTests.length > 0 ? (
                upcomingTests.map(test => (
                  <div key={test.id} className="p-3 bg-muted rounded-lg border border-border">
                    <h4 className="font-semibold text-sm font-heading">{test.title}</h4>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {test.duration_mins} min
                      </span>
                      <span className="flex items-center gap-1">
                        <Target className="w-3 h-3" />
                        {test.total_questions} Q
                      </span>
                    </div>
                    <Button
                      size="sm"
                      className="w-full mt-3"
                      onClick={() => navigate('/tests')}
                      data-testid={`start-test-btn-${test.id}`}
                    >
                      Start Test
                    </Button>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-30" />
                  <p>No upcoming tests</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="border-border shadow-sm" data-testid="recent-results-card">
          <CardHeader>
            <CardTitle className="font-heading">Recent Test Results</CardTitle>
          </CardHeader>
          <CardContent>
            {recentResults.length > 0 ? (
              <div className="space-y-3">
                {recentResults.map(result => (
                  <div
                    key={result.id}
                    className="flex items-center justify-between p-4 bg-muted rounded-lg border border-border hover:bg-accent transition-all cursor-pointer"
                    onClick={() => navigate(`/result/${result.id}`)}
                    data-testid={`result-item-${result.id}`}
                  >
                    <div className="flex-1">
                      <h4 className="font-semibold font-heading">{result.test_title}</h4>
                      <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                        <span>{result.correct_answers}/{result.total_questions} correct</span>
                        <span>{result.accuracy.toFixed(1)}% accuracy</span>
                        {result.rank && <span className="flex items-center gap-1"><Trophy className="w-3 h-3" />Rank {result.rank}</span>}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold font-heading text-success">{result.total_score}</div>
                      <div className="text-xs text-muted-foreground">Score</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Trophy className="w-16 h-16 mx-auto mb-4 opacity-30" />
                <p className="text-lg font-heading">No results yet</p>
                <p className="text-sm">Take your first test to see results here</p>
                <Button className="mt-4" onClick={() => navigate('/tests')} data-testid="take-first-test-btn">
                  Browse Tests
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default StudentDashboard;
