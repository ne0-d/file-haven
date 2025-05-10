# FileHaven - Frontend

A modern React-based frontend for the FileHaven application, providing an intuitive user interface for file management and storage.

## 🚀 Technology Stack

- **React 18** - Modern React with hooks and functional components
- **Tailwind CSS** - Utility-first CSS framework for rapid UI development
- **React Router** - Client-side routing
- **Axios** - HTTP client for API communication
- **React Dropzone** - Drag and drop file upload functionality
- **React Hot Toast** - Toast notifications
- **Heroicons** - Beautiful SVG icons

## 📋 Features

### 🔐 Authentication
- Custom UserId header authentication
- User switching between different accounts (user1, user2, user3)
- Persistent user selection via localStorage

### 📁 File Management
- **File Upload**: Drag and drop interface with progress tracking
- **File List**: Searchable and filterable file table
- **File Operations**: View, download, and delete files
- **Deduplication**: Visual indicators for original files vs references

### 🔍 Search & Filtering
- Real-time search by filename
- Advanced filtering by:
  - File size (min/max)
  - File type (MIME type)
- Sortable columns (size, upload date)
- Debounced search for optimal performance

### 📊 Storage Statistics
- Real-time storage usage visualization
- Deduplication savings calculation
- Storage quota warnings
- Visual progress bars and charts

### 🎨 User Experience
- Responsive design for all screen sizes
- Loading states and error handling
- Toast notifications for user feedback
- Intuitive navigation with tabs
- Modern, clean UI design

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 16+ and npm
- Backend Django server running on port 8000

### Installation

1. **Install dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Start development server**
   ```bash
   npm start
   ```

3. **Build for production**
   ```bash
   npm run build
   ```

The application will be available at `http://localhost:3000`

## 📁 Project Structure

```
frontend/
├── public/                 # Static assets
├── src/
│   ├── components/         # React components
│   │   ├── Header.js      # Application header with user selection
│   │   ├── Navigation.js  # Tab navigation
│   │   ├── FileList.js    # File listing with search/filter
│   │   ├── FileUpload.js  # File upload with drag & drop
│   │   └── StorageStats.js # Storage statistics dashboard
│   ├── contexts/          # React contexts
│   │   └── FileContext.js # Global file state management
│   ├── services/          # API services
│   │   └── api.js         # HTTP client and API methods
│   ├── App.js             # Main application component
│   ├── index.js           # Application entry point
│   └── index.css          # Global styles with Tailwind
├── package.json           # Dependencies and scripts
├── tailwind.config.js     # Tailwind CSS configuration
└── README.md             # This file
```

## 🔌 API Integration

The frontend integrates with the Django REST API using the following endpoints:

### Authentication
- Uses custom `UserId` header for all requests
- Default user: `user1`
- User selection stored in localStorage

### File Endpoints
- `GET /api/files/` - List files with search/filtering
- `POST /api/files/` - Upload new file
- `GET /api/files/{id}/` - Get file details
- `DELETE /api/files/{id}/` - Delete file
- `GET /api/files/storage_stats/` - Get storage statistics
- `GET /api/files/file_types/` - Get unique file types

### Error Handling
- Comprehensive error handling for all API responses
- User-friendly error messages
- Automatic retry logic for network issues
- Rate limiting and quota exceeded notifications

## 🎨 UI Components

### Design System
- **Colors**: Primary blue, success green, warning orange, danger red
- **Typography**: Inter font family with consistent sizing
- **Spacing**: Tailwind's spacing scale for consistency
- **Components**: Reusable button, card, input, and badge components

### Responsive Design
- Mobile-first approach
- Breakpoints: sm (640px), md (768px), lg (1024px), xl (1280px)
- Adaptive layouts for different screen sizes

## 🔧 Development

### Code Style
- Functional components with hooks
- Consistent naming conventions
- Proper prop validation
- Clean separation of concerns

### State Management
- React Context for global state
- Local state for component-specific data
- Optimistic updates for better UX

### Performance
- Debounced search inputs
- Lazy loading of components
- Efficient re-renders with proper dependencies
- Optimized bundle size

## 🚀 Deployment

### Production Build
```bash
npm run build
```

### Docker Deployment
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### Environment Variables
- `REACT_APP_API_URL` - Backend API URL (defaults to proxy)
- `REACT_APP_ENVIRONMENT` - Environment (development/production)

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm test -- --coverage

# Run tests in watch mode
npm test -- --watch
```

## 📝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 🔗 Backend Integration

This frontend is designed to work with the Django REST Framework backend. Ensure the backend is running and accessible at `http://localhost:8000` before starting the frontend.

For more information about the backend, see the [backend README](../backend/README.md).

## 📄 License

This project is part of the FileHaven application.
