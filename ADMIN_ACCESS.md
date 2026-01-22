# NEET Prep Pro - Admin Access

## 🔐 Admin Credentials

**Email:** admin@neetprep.com  
**Password:** admin123

⚠️ **IMPORTANT:** Please change this password after your first login!

## Security Features

- ✅ Admin role is **restricted** - cannot be selected during registration
- ✅ Only pre-created admin accounts can access admin features
- ✅ Admin registration via API is **blocked**
- ✅ Only Student and Teacher roles can register publicly

## Creating Additional Admin Users

If you need to create additional admin users, use the script:

```bash
python3 /app/scripts/create_admin.py
```

You can modify the script to add different admin credentials.

## Access Levels

### Admin
- Full system access
- Manage all users, teachers, and students
- View all batches and tests
- System statistics and analytics

### Teacher
- Create and manage tests
- Manage question bank (manual + CSV upload)
- Create batches
- View student results and analytics

### Student
- Take tests
- View results and analytics
- Track performance over time
- Access to assigned tests only
