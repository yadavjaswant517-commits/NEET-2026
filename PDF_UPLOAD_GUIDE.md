# 📄 PDF Question Upload Feature - User Guide

## Overview
Teachers and admins can now upload question papers in PDF format, and the system will automatically extract questions using AI.

---

## How It Works

### 1. **AI-Powered Extraction**
- Upload a PDF containing NEET-style MCQ questions
- AI (GPT-4) analyzes the content and extracts:
  - Question text
  - Four options (A, B, C, D)
  - Correct answer
  - Subject (Physics, Chemistry, Botany, Zoology)
  - Chapter name
  - Difficulty level (Easy, Medium, Hard)

### 2. **Automatic Processing**
- Questions are parsed and validated
- Automatically added to the question bank
- Ready to use in test creation immediately

---

## Requirements

### PDF Format
✅ **Must have:**
- Readable text (not scanned images)
- MCQ format with 4 options labeled A, B, C, D
- Correct answers indicated
- Clear question structure

❌ **Won't work with:**
- Scanned/image-based PDFs
- PDFs without text layer
- Non-MCQ formats
- PDFs without answers

### Best Results With:
- Properly formatted NEET question papers
- Clear question numbering
- Distinct option labels (A, B, C, D)
- Answer key included in the PDF

---

## How to Use

### Step 1: Navigate to Question Bank
1. Login as Teacher or Admin
2. Go to Dashboard
3. Click "Manage Question Bank"

### Step 2: Upload PDF
1. Click on **"Upload PDF"** tab
2. Click **"Choose File"** button
3. Select your PDF file
4. Wait for processing (10-30 seconds)

### Step 3: Review Results
- System will show: "Successfully extracted and added X questions from PDF"
- Questions automatically appear in Question Bank
- Ready to use in test creation

---

## Example PDF Structure

```
1. What is the SI unit of force?
   A) Newton
   B) Joule
   C) Watt
   D) Pascal
   Answer: A

2. Which organelle is known as the powerhouse of the cell?
   A) Nucleus
   B) Mitochondria
   C) Ribosome
   D) Chloroplast
   Answer: B
```

---

## Technical Details

### Supported Features
- **File Format:** PDF only
- **Processing Time:** 10-30 seconds
- **Max Questions:** Limited by PDF content (~50 questions per upload recommended)
- **AI Model:** GPT-4 via Emergent LLM

### Auto-Detection
The AI automatically detects:
- Subject based on question content
- Chapter based on keywords and context
- Difficulty based on question complexity
- Correct answer from answer key or indicators

### Default Values
If not detected in PDF:
- **Marks:** 4 (NEET standard)
- **Negative Marks:** 1 (NEET standard)
- **Difficulty:** Medium (if unclear)

---

## Limitations

1. **Text-Only PDFs:** Only works with text-based PDFs, not scanned images
2. **Format Dependency:** Better results with well-formatted papers
3. **Processing Time:** Takes 10-30 seconds depending on PDF size
4. **Internet Required:** Uses AI API, requires internet connection
5. **First 4000 characters:** Currently processes first ~4000 characters of PDF

---

## Troubleshooting

### "No text found in PDF"
**Solution:** PDF is image-based. Convert to text PDF using OCR tools or use CSV upload instead.

### "Failed to process PDF"
**Possible Causes:**
- Corrupted PDF file
- PDF too large
- Network issues
- Malformed question structure

**Solution:** Try a different PDF or use manual entry/CSV upload.

### Questions not extracted correctly
**Solution:** 
- Ensure PDF has clear question format
- Check that options are labeled A, B, C, D
- Verify answer key is included
- Try uploading smaller sections

---

## Alternative Upload Methods

If PDF upload doesn't work:

### 1. CSV Upload
- Download sample CSV template
- Fill in questions manually
- Upload CSV file
- Instant import

### 2. Manual Entry
- Use the "Add Question" form
- Enter one question at a time
- Complete control over all fields

---

## Best Practices

1. ✅ Use properly formatted NEET question papers
2. ✅ Include answer keys in the PDF
3. ✅ Upload smaller batches (10-20 questions) for better accuracy
4. ✅ Review extracted questions before creating tests
5. ✅ Keep PDFs text-based, not scanned
6. ✅ Use clear option labels (A, B, C, D)

---

## Support

For issues or questions:
- Check if PDF is text-based (can you select/copy text?)
- Verify PDF structure matches examples above
- Try CSV upload as alternative
- Contact admin for assistance

---

**Feature Status:** ✅ Live & Operational  
**AI Provider:** GPT-4 via Emergent LLM  
**Processing:** Cloud-based  
**Availability:** Teachers & Admins only
