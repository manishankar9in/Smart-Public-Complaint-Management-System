# 🏛️ Smart Public Complaint Management System

### AI-Based Public Complaint Priority and Response System

An intelligent full-stack platform designed to simplify public grievance management by connecting citizens, field workers, and administrators through a centralized complaint registration, prioritization, assignment, and resolution workflow.

The system uses AI-based priority scoring, location-aware worker routing, GPS-supported complaint evidence, and automated notifications to improve the transparency and efficiency of public service delivery.

<p align="center">
  <a href="https://smartcomplainx.vercel.app/"><strong>🌐 Live Demo</strong></a> |
  <a href="https://github.com/manishankar9in/Smart-Public-Complaint-Management-System"><strong>💻 GitHub Repository</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?logo=react" alt="React" />
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Python-3-3776AB?logo=python" alt="Python" />
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Firebase-Authentication-FFCA28?logo=firebase" alt="Firebase" />
  <img src="https://img.shields.io/badge/Vercel-Deployment-000000?logo=vercel" alt="Vercel" />
</p>

---

## 🌍 Project Overview

Traditional public complaint systems often face challenges such as delayed responses, manual complaint assignment, limited transparency, and difficulty tracking resolution progress.

The Smart Public Complaint Management System addresses these challenges through a centralized digital platform.

Citizens can register complaints with descriptions, categories, and location-based evidence. The system evaluates complaint priority using an AI-based scoring engine. Administrators can verify complaints and assign suitable field workers based on department and location. Workers can update progress and submit resolution evidence.

The platform provides a structured workflow that helps improve accountability, complaint tracking, and public service response.

## ✨ Key Features

### 👤 1. Citizen Portal
- Citizen registration and login.
- Email verification and password recovery.
- Submit public complaints with descriptions and categories.
- Select department and complaint type.
- Capture complaint photographs with GPS location.
- Track complaint status and progress.
- Receive notifications and email updates.
- Submit feedback about complaint resolution.

### 🤖 2. AI-Based Complaint Priority Scoring
- Automatically evaluate complaints during submission.
- Analyze complaint category, description, and keywords.
- Evaluate severity, urgency, public impact, and delay risk.
- Calculate a priority score.
- Categorize complaints into Critical, High, Medium, and Low priority levels.
- Identify the relevant operational department.

**Priority scoring formula:**

`Priority Score = (Severity × 0.4) + (Urgency × 0.3) + (Impact × 0.2) + (Delay Risk × 0.1)`

The scoring engine uses category-based weights and keyword patterns to evaluate complaint urgency and risk.

### 🛠️ 3. Field Worker Management
- Worker registration and authentication.
- Worker dashboard for assigned complaints.
- View complaint details and location information.
- Receive assignment notifications.
- Update complaint processing status.
- Submit completion updates and photographic evidence.
- Manage worker profile information.

### 🏢 4. Administrator Dashboard
- Centralized complaint management.
- Verify newly submitted complaints.
- Review AI-generated priority levels.
- Assign complaints to suitable field workers.
- Filter complaints by department and location.
- Monitor ongoing and completed complaints.
- Manage workers and public complaints.
- View complaint analytics and statistics.

### 📍 5. GPS and Location Integration
- Capture complaint location using GPS.
- Record latitude and longitude.
- Support location-based complaint evidence.
- Display complaint locations using Google Maps.
- Support location-based worker assignment.

### 🔔 6. Notification and Email System
- Complaint submission notifications.
- Worker assignment notifications.
- Complaint status update notifications.
- Email verification workflows.
- Automated email communication using Brevo.
- In-app notification management.

### 📊 7. Complaint Tracking and Analytics
- Track complaints through different workflow stages.
- View pending, processing, and completed complaints.
- Monitor complaint priority levels.
- Access public complaint statistics.
- Maintain complaint resolution records.

### 🗂️ 8. Department and Location Management
- Department-based complaint categorization.
- Comprehensive department and complaint-type catalog.
- State and district selection across India.
- Support for custom departments and other complaint types.

---

## 🔄 Complaint Processing Workflow

```text
Citizen Registers / Logs In
          |
          ▼
   Submit Public Complaint
          |
          ▼
  Add Description and Evidence
          |
          ▼
   AI Priority Evaluation
          |
          ▼
   Admin Complaint Verification
          |
          ▼
   Assign Suitable Field Worker
          |
          ▼
    Worker Processes Complaint
          |
          ▼
 Worker Uploads Resolution Proof
          |
          ▼
    Admin Reviews Resolution
          |
          ▼
     Complaint Resolved
          |
          ▼
   Citizen Receives Notification
```

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| JavaScript | Application logic |
| Vite | Frontend development server and build tool |
| Tailwind CSS | Responsive UI styling |
| Python | Backend development |
| FastAPI | REST API development |
| MongoDB Atlas | Database management |
| Motor | Asynchronous MongoDB operations |
| Firebase Authentication | User authentication |
| JWT | Token-based authentication |
| Google Maps API | Maps and location integration |
| Brevo | Email notifications and verification |
| n8n | Optional workflow automation integration |
| Vercel | Application deployment |
| Git & GitHub | Version control |

---

## 🏗️ Project Architecture

```text
Smart-Public-Complaint-Management-System/
│
├── backend/
│   ├── api/
│   │   └── index.py
│   ├── database/
│   │   ├── db.py
│   │   ├── db_init.py
│   │   └── data_seed.py
│   ├── models/
│   │   └── complaint.py
│   ├── routes/
│   │   ├── admin.py
│   │   ├── analytics.py
│   │   ├── auth.py
│   │   ├── complaints.py
│   │   ├── departments.py
│   │   ├── notifications.py
│   │   ├── workers.py
│   │   └── worker_auth.py
│   ├── scoring_engine/
│   │   └── ai_priority.py
│   ├── services/
│   │   ├── category_mapping.py
│   │   ├── email_service.py
│   │   ├── notifications.py
│   │   └── worker_routing.py
│   ├── utils/
│   ├── config.py
│   ├── main.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── config/
│   │   ├── context/
│   │   ├── data/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── styles/
│   │   └── utils/
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── LICENSE
└── README.md
```

---

## ⚙️ Getting Started

Follow these steps to run the project locally.

### Prerequisites

- Node.js and npm
- Python 3.10 or later
- MongoDB Atlas account
- Firebase project
- Google Maps API key (for map functionality)
- Brevo account (for email functionality)

### 1. Clone the Repository

```bash
git clone https://github.com/manishankar9in/Smart-Public-Complaint-Management-System.git
```

### 2. Navigate to the Project

```bash
cd Smart-Public-Complaint-Management-System
```

### 3. Configure the Backend

Open the backend directory:

```bash
cd backend
```

Create a `.env` file inside the backend directory.

Configure the required settings:

```env
# Database
MONGODB_URL=your_mongodb_connection_string
DATABASE_NAME=smart_public

# Authentication
FIREBASE_PROJECT_ID=your_firebase_project_id
JWT_SECRET=your_secure_random_secret
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=10080

# Frontend URL
FRONTEND_URL=http://localhost:5173

# Email Configuration
BREVO_API_KEY=your_brevo_api_key
SMTP_FROM_EMAIL=your_verified_sender_email
SMTP_FROM_NAME=Smart Public Complaint System

# Optional Automation
N8N_WEBHOOK_URL=
```

Install Python dependencies:

```bash
pip install -r requirements.txt
```

Start the backend server:

```bash
uvicorn main:app --reload --port 8000
```

Backend API:

```text
http://localhost:8000
```

API documentation:

```text
http://localhost:8000/docs
```

### 4. Configure the Frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Configure Firebase using your Firebase project credentials in the frontend Firebase configuration.

Configure the frontend API base URL according to the API configuration in the project.

### 5. Start the Frontend

```bash
npm run dev
```

Open the application:

```text
http://localhost:5173
```

---

## 🔐 Security and Configuration

- Keep database connection strings and API keys private.
- Never commit `.env` files or Firebase service credentials.
- Use a strong, randomly generated JWT secret in production.
- Configure Firebase Authentication and authorized domains.
- Configure the correct frontend URL for email verification links.
- Restrict database access through appropriate MongoDB Atlas network rules.

---

## 🚀 Deployment

The application uses Vercel deployment configurations for the frontend and Python backend.

Deployment involves:

1. Push the project to GitHub.
2. Deploy the frontend using the `frontend` directory.
3. Deploy the backend using the `backend` directory and its Vercel configuration.
4. Configure the required environment variables in the deployment platform.
5. Connect the backend to MongoDB Atlas.
6. Configure Firebase authorized domains.
7. Update frontend API configuration to point to the deployed backend.
8. Test complaint registration, authentication, assignment, notifications, and resolution workflows.

---

## 🔮 Future Enhancements

- Advanced AI-based complaint classification.
- Improved duplicate complaint detection.
- Predictive complaint resolution analytics.
- Enhanced worker route optimization.
- More detailed public transparency dashboards.
- Advanced SLA monitoring and escalation.
- Multilingual citizen support.
- Integration with additional government service platforms.

---

## 🤝 Contributing

Contributions, suggestions, and improvements are welcome.

1. Fork the repository.
2. Create a new feature branch.
3. Implement your changes.
4. Commit and push your changes.
5. Submit a pull request.

---

## 👨‍💻 Developer

**Mani Shankar Yellumgudla**

Computer Science Engineering (AI & ML)

- GitHub: [@manishankar9in](https://github.com/manishankar9in)
- Project Repository: [Smart Public Complaint Management System](https://github.com/manishankar9in/Smart-Public-Complaint-Management-System)
- Live Application: [Smart Public Complaint System](https://smartcomplainx.vercel.app/)

---

<p align="center">
  <strong>Built with ❤️ to make public service delivery smarter, faster, and more transparent.</strong>
  <br />
  Empowering Citizens. Improving Governance. 🏛️
</p>
