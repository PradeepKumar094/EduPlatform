# Learning Management System (LMS)

A comprehensive Learning Management System built with modern web technologies, featuring course management, user authentication, progress tracking, and real-time notifications.

## 🚀 Technology Stack

### Backend
- **Node.js** with **Express.js** and **TypeScript**
- **PostgreSQL** database with **Prisma ORM**
- **JWT** authentication
- **Socket.io** for real-time features
- **Multer** for file uploads

### Frontend
- **React.js** with **TypeScript**
- **Tailwind CSS** for styling
- **React Router** for navigation
- **Axios** for API calls
- **React Hot Toast** for notifications
- **Lucide React** for icons

## ✨ Features

### Core Functionality
- **User Authentication & Authorization** (Students, Teachers, Admins)
- **Course Creation & Management**
- **Content Delivery** (lessons, videos, documents)
- **Assignment System** with submissions and grading
- **Progress Tracking** for students
- **Real-time Notifications**
- **Responsive Design** (mobile-friendly)

### User Roles
- **Students**: Enroll in courses, submit assignments, track progress
- **Teachers**: Create courses, manage content, grade assignments
- **Admins**: Full system access and user management

## 🛠️ Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL database
- npm or yarn package manager

### 1. Clone and Install Dependencies```b
ash
# Install root dependencies
npm run install:all

# Or install manually
npm install
cd server && npm install
cd ../client && npm install
```

### 2. Database Setup

```bash
# Create PostgreSQL database
createdb lms_db

# Copy environment file
cd server
cp .env.example .env

# Update .env with your database credentials
DATABASE_URL="postgresql://username:password@localhost:5432/lms_db"
JWT_SECRET="your-super-secret-jwt-key-here"
```

### 3. Initialize Database

```bash
cd server
npm run db:generate
npm run db:push
```

### 4. Start Development Servers

```bash
# From root directory - starts both frontend and backend
npm run dev

# Or start individually
npm run server:dev  # Backend on port 5000
npm run client:dev  # Frontend on port 3000
```

## 📱 Usage

### Demo Accounts
- **Teacher**: teacher@demo.com / demo123
- **Student**: student@demo.com / demo123

### Key Features Demo
1. **Course Management**: Teachers can create and publish courses
2. **Enrollment**: Students can browse and enroll in courses
3. **Progress Tracking**: Real-time progress updates
4. **Assignments**: Create, submit, and grade assignments
5. **Notifications**: Real-time updates for course activities

## 🏗️ Project Structure

```
lms-platform/
├── server/                 # Backend API
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── middleware/    # Auth & validation
│   │   └── index.ts       # Server entry point
│   ├── prisma/            # Database schema
│   └── package.json
├── client/                # Frontend React app
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── contexts/      # React contexts
│   │   └── types/         # TypeScript types
│   └── package.json
└── package.json           # Root package.json
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

### Courses
- `GET /api/courses` - Get all published courses
- `GET /api/courses/:id` - Get course details
- `POST /api/courses` - Create course (teachers only)
- `POST /api/courses/:id/enroll` - Enroll in course

### User Management
- `GET /api/users` - Get all users (admin only)
- `PUT /api/users/profile` - Update user profile

## 🚀 Deployment

### Production Build
```bash
cd client
npm run build

cd ../server
npm run build
```

### Environment Variables
```env
DATABASE_URL=your_production_database_url
JWT_SECRET=your_production_jwt_secret
NODE_ENV=production
PORT=5000
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Check the documentation
- Review the demo implementation

---

Built with ❤️ using modern web technologies for scalable learning management.