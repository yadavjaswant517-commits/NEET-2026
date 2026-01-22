import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth, API } from '../App';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const CreateTestPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [batches, setBatches] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [selectedQuestions, setSelectedQuestions] = useState([]);
  const [loading, setLoading] = useState(false);

  const [testData, setTestData] = useState({
    title: '',
    description: '',
    duration_mins: 180,
    test_type: 'Full Syllabus',
    batch_ids: []
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [batchesRes, questionsRes] = await Promise.all([
        axios.get(`${API}/batches`),
        axios.get(`${API}/questions`)
      ]);
      setBatches(batchesRes.data);
      setQuestions(questionsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    }
  };

  const handleSubjectToggle = (subject) => {
    setSelectedSubjects(prev => 
      prev.includes(subject) 
        ? prev.filter(s => s !== subject)
        : [...prev, subject]
    );
  };

  const filteredQuestions = selectedSubjects.length > 0
    ? questions.filter(q => selectedSubjects.includes(q.subject))
    : questions;

  const handleQuestionToggle = (questionId) => {
    setSelectedQuestions(prev =>
      prev.includes(questionId)
        ? prev.filter(id => id !== questionId)
        : [...prev, questionId]
    );
  };

  const handleBatchToggle = (batchId) => {
    setTestData(prev => ({
      ...prev,
      batch_ids: prev.batch_ids.includes(batchId)
        ? prev.batch_ids.filter(id => id !== batchId)
        : [...prev.batch_ids, batchId]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (selectedQuestions.length === 0) {
      toast.error('Please select at least one question');
      return;
    }

    if (testData.batch_ids.length === 0) {
      toast.error('Please select at least one batch');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...testData,
        subjects: selectedSubjects,
        question_ids: selectedQuestions
      };

      await axios.post(`${API}/tests`, payload);
      toast.success('Test created successfully!');
      navigate('/');
    } catch (error) {
      console.error('Error creating test:', error);
      toast.error(error.response?.data?.detail || 'Failed to create test');
    } finally {
      setLoading(false);
    }
  };

  const subjects = ['Physics', 'Chemistry', 'Botany', 'Zoology'];

  return (
    <div className="min-h-screen bg-muted">
      <header className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-heading font-bold text-foreground">Create Test</h1>
            <p className="text-sm text-muted-foreground">Design a new test for your students</p>
          </div>
          <Button variant="outline" onClick={() => navigate('/')} data-testid="back-btn">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="font-heading">Test Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Test Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., NEET Mock Test 2025 - Series 1"
                  value={testData.title}
                  onChange={(e) => setTestData({ ...testData, title: e.target.value })}
                  required
                  data-testid="test-title-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Brief description of the test"
                  value={testData.description}
                  onChange={(e) => setTestData({ ...testData, description: e.target.value })}
                  rows={3}
                  data-testid="test-description-input"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (minutes) *</Label>
                  <Input
                    id="duration"
                    type="number"
                    min="1"
                    value={testData.duration_mins}
                    onChange={(e) => setTestData({ ...testData, duration_mins: parseInt(e.target.value) })}
                    required
                    data-testid="test-duration-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="test-type">Test Type</Label>
                  <Select
                    value={testData.test_type}
                    onValueChange={(value) => setTestData({ ...testData, test_type: value })}
                  >
                    <SelectTrigger data-testid="test-type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Full Syllabus">Full Syllabus</SelectItem>
                      <SelectItem value="Part Test">Part Test</SelectItem>
                      <SelectItem value="Subject-wise">Subject-wise</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="font-heading">Select Batches *</CardTitle>
              <CardDescription>Choose which batches can take this test</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {batches.map(batch => (
                  <div key={batch.id} className="flex items-center space-x-2 p-3 bg-muted rounded-lg border border-border">
                    <Checkbox
                      id={`batch-${batch.id}`}
                      checked={testData.batch_ids.includes(batch.id)}
                      onCheckedChange={() => handleBatchToggle(batch.id)}
                      data-testid={`batch-checkbox-${batch.id}`}
                    />
                    <label htmlFor={`batch-${batch.id}`} className="flex-1 cursor-pointer">
                      <div className="font-semibold text-sm">{batch.name}</div>
                      <div className="text-xs text-muted-foreground">{batch.student_count} students</div>
                    </label>
                  </div>
                ))}
              </div>
              {batches.length === 0 && (
                <p className="text-center text-muted-foreground py-4">No batches available</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="font-heading">Select Questions *</CardTitle>
              <CardDescription>Filter by subjects and select questions for the test</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="mb-2 block">Filter by Subjects</Label>
                <div className="flex flex-wrap gap-2">
                  {subjects.map(subject => (
                    <Button
                      key={subject}
                      type="button"
                      variant={selectedSubjects.includes(subject) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => handleSubjectToggle(subject)}
                      data-testid={`subject-filter-${subject}`}
                    >
                      {subject}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="text-sm text-muted-foreground">
                Selected: {selectedQuestions.length} questions
              </div>

              <div className="max-h-96 overflow-y-auto space-y-2">
                {filteredQuestions.map(question => (
                  <div key={question.id} className="flex items-start space-x-3 p-3 bg-muted rounded-lg border border-border">
                    <Checkbox
                      id={`question-${question.id}`}
                      checked={selectedQuestions.includes(question.id)}
                      onCheckedChange={() => handleQuestionToggle(question.id)}
                      data-testid={`question-checkbox-${question.id}`}
                      className="mt-1"
                    />
                    <label htmlFor={`question-${question.id}`} className="flex-1 cursor-pointer">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded">{question.subject}</span>
                        <span className="text-xs text-muted-foreground">{question.chapter}</span>
                        <span className="text-xs text-muted-foreground">{question.difficulty}</span>
                      </div>
                      <div className="text-sm">{question.question_text.substring(0, 100)}...</div>
                    </label>
                  </div>
                ))}
              </div>

              {filteredQuestions.length === 0 && (
                <p className="text-center text-muted-foreground py-8">No questions available. Please add questions first.</p>
              )}
            </CardContent>
          </Card>

          <div className="flex items-center justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => navigate('/')} data-testid="cancel-btn">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} data-testid="create-test-submit-btn">
              {loading ? 'Creating...' : 'Create Test'}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
};

export default CreateTestPage;
