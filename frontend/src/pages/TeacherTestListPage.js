import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth, API } from '../App';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Clock, FileText, Target, LogOut, Key } from 'lucide-react';
import { toast } from 'sonner';

const TeacherTestListPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTests();
  }, []);

  const fetchTests = async () => {
    try {
      const response = await axios.get(`${API}/tests`);
      setTests(response.data);
    } catch (error) {
      console.error('Error fetching tests:', error);
      toast.error('Failed to load tests');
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

  return (
    <div className="min-h-screen bg-muted">
      <header className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">All Tests</h1>
            <p className="text-sm text-muted-foreground">Manage and view answer keys</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/')} data-testid="back-to-dashboard-btn">
              Dashboard
            </Button>
            <Button variant="ghost" onClick={logout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tests.map(test => (
            <Card key={test.id} className="border-border shadow-sm hover:shadow-md transition-all" data-testid={`test-card-${test.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="font-heading text-lg">{test.title}</CardTitle>
                    <CardDescription className="font-body mt-1">{test.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      Duration
                    </span>
                    <span className="font-semibold">{test.duration_mins} minutes</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <FileText className="w-4 h-4" />
                      Questions
                    </span>
                    <span className="font-semibold">{test.total_questions}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Target className="w-4 h-4" />
                      Total Marks
                    </span>
                    <span className="font-semibold">{test.total_marks}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {test.subjects.map(subject => (
                    <Badge key={subject} variant="outline" className="text-xs">{subject}</Badge>
                  ))}
                </div>

                <Button
                  className="w-full"
                  onClick={() => navigate(`/answer-key/${test.id}`)}
                  data-testid={`view-answer-key-btn-${test.id}`}
                >
                  <Key className="w-4 h-4 mr-2" />
                  View Answer Key
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {tests.length === 0 && (
          <div className="text-center py-20">
            <FileText className="w-20 h-20 mx-auto mb-4 text-muted-foreground opacity-30" />
            <h3 className="text-xl font-heading font-semibold text-foreground mb-2">No tests created yet</h3>
            <p className="text-muted-foreground">Create your first test to generate answer keys</p>
            <Button className="mt-4" onClick={() => navigate('/teacher/create-test')}>
              Create Test
            </Button>
          </div>
        )}
      </main>
    </div>
  );
};

export default TeacherTestListPage;
