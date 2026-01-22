import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth, API } from '../App';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Users, BookOpen, FileText, TrendingUp, LogOut, Plus } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { toast } from 'sonner';

const TeacherDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [batches, setBatches] = useState([]);
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBatchDialog, setShowBatchDialog] = useState(false);
  const [batchForm, setBatchForm] = useState({ name: '', description: '' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [batchesRes, testsRes] = await Promise.all([
        axios.get(`${API}/batches`),
        axios.get(`${API}/tests`)
      ]);
      setBatches(batchesRes.data);
      setTests(testsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await axios.post(`${API}/batches`, batchForm);
      toast.success('Batch created successfully!');
      setShowBatchDialog(false);
      setBatchForm({ name: '', description: '' });
      fetchData();
    } catch (error) {
      console.error('Error creating batch:', error);
      toast.error(error.response?.data?.detail || 'Failed to create batch');
    } finally {
      setCreating(false);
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
            <h1 className="text-2xl font-heading font-bold text-foreground">Teacher Dashboard</h1>
            <p className="text-sm text-muted-foreground">Welcome back, {user.name}</p>
          </div>
          <Button variant="ghost" onClick={logout} data-testid="logout-btn">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-border shadow-sm" data-testid="total-batches-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Total Batches</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-heading font-bold text-foreground">{batches.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {batches.reduce((sum, b) => sum + b.student_count, 0)} total students
              </p>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="total-tests-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Tests Created</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-heading font-bold text-primary">{tests.length}</div>
              <p className="text-xs text-muted-foreground mt-1">across all batches</p>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="total-students-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Total Students</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-heading font-bold text-success">
                {batches.reduce((sum, b) => sum + b.student_count, 0)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">enrolled</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-border shadow-sm" data-testid="quick-actions-card">
            <CardHeader>
              <CardTitle className="font-heading">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Dialog open={showBatchDialog} onOpenChange={setShowBatchDialog}>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    data-testid="create-batch-btn"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create New Batch
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Batch</DialogTitle>
                    <DialogDescription>
                      Add a new batch to organize your students
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreateBatch}>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="batch-name">Batch Name *</Label>
                        <Input
                          id="batch-name"
                          placeholder="e.g., Batch 2025-A"
                          value={batchForm.name}
                          onChange={(e) => setBatchForm({ ...batchForm, name: e.target.value })}
                          required
                          data-testid="batch-name-input"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="batch-description">Description</Label>
                        <Textarea
                          id="batch-description"
                          placeholder="Brief description of the batch"
                          value={batchForm.description}
                          onChange={(e) => setBatchForm({ ...batchForm, description: e.target.value })}
                          rows={3}
                          data-testid="batch-description-input"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={creating} data-testid="batch-submit-btn">
                        {creating ? 'Creating...' : 'Create Batch'}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>

              <Button
                className="w-full justify-start"
                onClick={() => navigate('/teacher/create-test')}
                data-testid="create-test-btn"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create New Test
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => navigate('/teacher/tests')}
                data-testid="view-all-tests-btn"
              >
                <FileText className="w-4 h-4 mr-2" />
                View All Tests & Answer Keys
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => navigate('/teacher/questions')}
                data-testid="manage-questions-btn"
              >
                <BookOpen className="w-4 h-4 mr-2" />
                Manage Question Bank
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="batches-card">
            <CardHeader>
              <CardTitle className="font-heading">Your Batches</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {batches.map(batch => (
                <div key={batch.id} className="p-3 bg-muted rounded-lg border border-border">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-sm font-heading">{batch.name}</h4>
                      <p className="text-xs text-muted-foreground mt-1">
                        {batch.student_count} students
                      </p>
                    </div>
                    <Users className="w-5 h-5 text-muted-foreground" />
                  </div>
                </div>
              ))}
              {batches.length === 0 && (
                <p className="text-center text-muted-foreground py-4">No batches yet</p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="border-border shadow-sm" data-testid="recent-tests-card">
          <CardHeader>
            <CardTitle className="font-heading">Recent Tests</CardTitle>
          </CardHeader>
          <CardContent>
            {tests.length > 0 ? (
              <div className="space-y-2">
                {tests.slice(0, 5).map(test => (
                  <div key={test.id} className="p-4 bg-muted rounded-lg border border-border">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold font-heading">{test.title}</h4>
                        <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                          <span>{test.total_questions} questions</span>
                          <span>{test.duration_mins} minutes</span>
                          <span>{test.subjects.join(', ')}</span>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/answer-key/${test.id}`)}
                        data-testid={`view-answer-key-btn-${test.id}`}
                      >
                        <FileText className="w-4 h-4 mr-2" />
                        Answer Key
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="w-16 h-16 mx-auto mb-4 opacity-30" />
                <p className="text-lg font-heading">No tests created yet</p>
                <Button className="mt-4" onClick={() => navigate('/teacher/create-test')} data-testid="create-first-test-btn">
                  Create Your First Test
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default TeacherDashboard;
