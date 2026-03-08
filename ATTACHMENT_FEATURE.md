# File Attachment Feature

## Overview
Successfully implemented file attachment functionality for Kanban cards, allowing users to upload, view, download, and delete attachments.

## Backend Implementation

### 1. Dependencies
- **multer**: File upload middleware for handling multipart/form-data

### 2. Files Created/Modified

#### `backend/middleware/upload.js` (NEW)
- Configured multer for file uploads
- Storage: Company-specific directories (`uploads/{companyName}/`)
- File naming: `{originalname}-{timestamp}-{random}.{ext}`
- File type validation: Images, PDFs, Office documents, archives, text files
- Size limit: 10MB per file
- Supported formats:
  - Images: JPEG, PNG, GIF, WebP, SVG
  - Documents: PDF, Word, Excel, PowerPoint, Text, CSV
  - Archives: ZIP, RAR, 7Z
  - Other: JSON, Markdown

#### `backend/controllers/cardController.js` (MODIFIED)
- Added `uploadAttachment()` function
  - Handles file upload to card
  - Creates attachment record with metadata
  - Logs activity
- Added `deleteAttachment()` function
  - Removes attachment from card
  - Deletes physical file from filesystem
  - Logs activity

#### `backend/routes/cardRoutes.js` (MODIFIED)
- Added POST `/cards/:id/attachments` - Upload attachment
- Added DELETE `/cards/:id/attachments/:attachmentId` - Delete attachment
- Integrated multer middleware for file handling

#### `backend/server.js` (MODIFIED)
- Added static file serving for `/uploads` directory
- Files accessible at: `http://localhost:14888/uploads/{companyName}/{filename}`

### 3. Card Model
The Card model already had attachments field with structure:
```javascript
attachments: [{
  name: String,           // Original filename
  url: String,            // Relative URL path
  type: String,           // MIME type
  size: Number,           // File size in bytes
  uploadedBy: ObjectId,   // User who uploaded
  uploadedAt: Date        // Upload timestamp
}]
```

## Frontend Implementation

### 1. Files Modified

#### `frontend/src/services/api.js` (MODIFIED)
- Added `uploadAttachment(cardId, file)` function
  - Creates FormData with file
  - Sets Content-Type to multipart/form-data
- Added `deleteAttachment(cardId, attachmentId)` function

#### `frontend/src/pages/BoardView.jsx` (MODIFIED)
- Added imports: `FiPaperclip`, `FiDownload`, `cardAPI`
- Added state: `uploadingAttachment`
- Added `handleUploadAttachment()` function
  - Validates file size (max 10MB)
  - Uploads file via API
  - Updates card state
  - Shows success/error notifications
- Added `handleDeleteAttachment()` function
  - Confirms deletion
  - Removes attachment via API
  - Updates card state
- Added Attachments UI section in card modal
  - Lists all attachments with name, size, date
  - Download button for each attachment
  - Delete button for each attachment
  - Upload button with file input

#### `frontend/src/pages/BoardView.css` (MODIFIED)
- Added comprehensive styling for attachments:
  - `.attachments-list` - Container for attachment items
  - `.attachment-item` - Individual attachment card
  - `.attachment-info` - File icon and details
  - `.attachment-details` - Filename and metadata
  - `.attachment-actions` - Download and delete buttons
  - `.attachment-upload` - Upload button styling
  - Hover effects and transitions

## Features

### User Capabilities
1. **Upload Files**
   - Click "Add Attachment" button in card modal
   - Select file from computer
   - Automatic upload with progress indication
   - File size validation (max 10MB)
   - Type validation (images, documents, archives)

2. **View Attachments**
   - See all attachments in card modal
   - Display filename, size, and upload date
   - Visual file icon indicator

3. **Download Files**
   - Click download icon or filename
   - Opens in new tab or downloads directly
   - Preserves original filename

4. **Delete Attachments**
   - Click delete icon
   - Confirmation dialog
   - Removes from database and filesystem

### Security Features
- Multi-tenant isolation (files stored per company)
- Authentication required for all operations
- Board access validation
- File type whitelist
- File size limits
- Secure file paths

### Technical Features
- Company-specific file organization
- Unique filename generation (prevents conflicts)
- Automatic directory creation
- Graceful error handling
- Activity logging
- Real-time UI updates

## File Structure
```
backend/
├── uploads/                    # Upload directory (auto-created)
│   └── {companyName}/         # Company-specific folders
│       └── {files}            # Uploaded files
├── middleware/
│   └── upload.js              # Multer configuration
├── controllers/
│   └── cardController.js      # Attachment handlers
└── routes/
    └── cardRoutes.js          # Attachment routes

frontend/
├── src/
│   ├── services/
│   │   └── api.js             # API functions
│   └── pages/
│       ├── BoardView.jsx      # UI and handlers
│       └── BoardView.css      # Attachment styling
```

## API Endpoints

### Upload Attachment
```
POST /api/cards/:id/attachments
Content-Type: multipart/form-data
Headers: Authorization, x-company-name

Body: FormData with 'file' field

Response:
{
  "success": true,
  "data": {Card object with attachments},
  "attachment": {Newly added attachment}
}
```

### Delete Attachment
```
DELETE /api/cards/:id/attachments/:attachmentId
Headers: Authorization, x-company-name

Response:
{
  "success": true,
  "data": {Updated card object},
  "message": "Attachment deleted successfully"
}
```

### Access File
```
GET /uploads/{companyName}/{filename}
```

## Usage Example

1. Open a card in the Kanban board
2. Scroll to "Attachments" section
3. Click "Add Attachment" button
4. Select a file (image, PDF, document, etc.)
5. File uploads automatically
6. Attachment appears in list with download/delete options
7. Click filename or download icon to view/download
8. Click delete icon to remove attachment

## Benefits
- **Centralized File Management**: All card-related files in one place
- **Multi-tenant Safe**: Complete data isolation between companies
- **User-Friendly**: Simple drag-and-drop style interface
- **Flexible**: Supports multiple file types
- **Secure**: Proper authentication and validation
- **Scalable**: Organized file structure for growth

## Future Enhancements
- Drag-and-drop file upload
- Image preview/thumbnails
- File versioning
- Bulk upload
- Cloud storage integration (S3, Azure Blob)
- File compression
- Virus scanning
- Advanced file search
- File sharing links
- Access control per attachment

## Testing
To test the attachment feature:
1. Start backend: `cd backend && npm start`
2. Start frontend: `cd frontend && npm run dev`
3. Login to the application
4. Open any board and card
5. Try uploading various file types
6. Test download and delete functionality
7. Verify files are stored in `backend/uploads/{companyName}/`

## Notes
- Files are stored on the server filesystem
- For production, consider cloud storage (S3, Azure, GCP)
- Implement backup strategy for uploaded files
- Monitor disk space usage
- Consider CDN for file delivery at scale
