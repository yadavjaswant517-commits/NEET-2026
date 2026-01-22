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
import { Users, BookOpen, GraduationCap, LogOut, UserPlus, Plus } from 'lucide-react';
import { toast } from 'sonner';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({ students: 0, teachers: 0, tests: 0, batches: 0 });
  const [loading, setLoading] = useState(true);
  const [showBatchDialog, setShowBatchDialog] = useState(false);
  const [batchForm, setBatchForm] = useState({ name: '', description: '' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [studentsRes, teachersRes, testsRes, batchesRes] = await Promise.all([
        axios.get(`${API}/users?role=student`),
        axios.get(`${API}/users?role=teacher`),
        axios.get(`${API}/tests`),
        axios.get(`${API}/batches`)
      ]);
      
      setStats({
        students: studentsRes.data.length,
        teachers: teachersRes.data.length,
        tests: testsRes.data.length,
        batches: batchesRes.data.length
      });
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
            <h1 className="text-2xl font-heading font-bold text-foreground">Admin Dashboard</h1>
            <p className="text-sm text-muted-foreground">System Overview</p>
          </div>
          <Button variant="ghost" onClick={logout} data-testid="logout-btn">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-border shadow-sm" data-testid="total-students-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Total Students</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-heading font-bold text-primary">{stats.students}</div>
              <p className="text-xs text-muted-foreground mt-1">enrolled</p>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="total-teachers-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Total Teachers</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-heading font-bold text-success">{stats.teachers}</div>
              <p className="text-xs text-muted-foreground mt-1">active faculty</p>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="total-tests-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Total Tests</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-heading font-bold text-warning">{stats.tests}</div>
              <p className="text-xs text-muted-foreground mt-1">created</p>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm" data-testid="total-batches-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs">Total Batches</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-heading font-bold text-foreground">{stats.batches}</div>
              <p className="text-xs text-muted-foreground mt-1">active</p>
            </CardContent>
          </Card>
        </div>

        <Card className="border-border shadow-sm" data-testid="admin-actions-card">
          <CardHeader>
            <CardTitle className="font-heading">Admin Actions</CardTitle>
            <CardDescription>Manage your NEET prep platform</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Dialog open={showBatchDialog} onOpenChange={setShowBatchDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" className="justify-start h-auto py-4" data-testid="create-batch-btn">
                  <div className="flex items-start gap-3">
                    <Plus className="w-5 h-5 mt-1" />
                    <div className="text-left">
                      <div className="font-semibold">Create Batch</div>
                      <div className="text-xs text-muted-foreground">Add a new student batch</div>
                    </div>
                  </div>
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Batch</DialogTitle>
                  <DialogDescription>
                    Add a new batch to organize students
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

            <Button variant="outline" className="justify-start h-auto py-4" data-testid="manage-teachers-btn">
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 mt-1" />
                <div className="text-left">
                  <div className="font-semibold">Manage Teachers</div>
                  <div className="text-xs text-muted-foreground">Add, edit or remove faculty members</div>
                </div>
              </div>
            </Button>

            <Button
              variant="outline"
              className="justify-start h-auto py-4"
              onClick={() => navigate('/admin/students')}
              data-testid="manage-students-btn"
            >
              <div className="flex items-start gap-3">
                <GraduationCap className="w-5 h-5 mt-1" />
                <div className="text-left">
                  <div className="font-semibold">Manage Students</div>
                  <div className="text-xs text-muted-foreground">View student details, mobile & class info</div>
                </div>
              </div>
            </Button>

            <Button
              variant="outline"
              className="justify-start h-auto py-4"
              onClick={() => navigate('/teacher/create-test')}
              data-testid="create-test-btn"
            >
              <div className="flex items-start gap-3">
                <BookOpen className="w-5 h-5 mt-1" />
                <div className="text-left">
                  <div className="font-semibold">Create Test</div>
                  <div className="text-xs text-muted-foreground">Design and schedule new tests</div>
                </div>
              </div>
            </Button>

            <Button
              variant="outline"
              className="justify-start h-auto py-4"
              onClick={() => navigate('/teacher/questions')}
              data-testid="manage-questions-btn"
            >
              <div className="flex items-start gap-3">
                <BookOpen className="w-5 h-5 mt-1" />
                <div className="text-left">
                  <div className="font-semibold">Question Bank</div>
                  <div className="text-xs text-muted-foreground">Add questions manually or via CSV</div>
                </div>
              </div>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm bg-primary/5" data-testid="platform-info-card">
          <CardContent className="pt-6">
            <div className="text-center">
              <h3 className="text-lg font-heading font-semibold mb-2">NEET Prep Pro Platform</h3>
              <p className="text-sm text-muted-foreground">
                Comprehensive test management system for NEET aspirants with advanced analytics
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default AdminDashboard;
