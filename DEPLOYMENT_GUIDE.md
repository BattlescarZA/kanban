# 🚀 Deployment Guide - Quanta Kanban

## Production URLs

- **Frontend**: https://kanban.quantanova.ai
- **Backend API**: https://bffkanban.quantanova.ai
- **Health Check**: https://bffkanban.quantanova.ai/health

---

## 📋 Pre-Deployment Checklist

### Backend Preparation

- [ ] Set production environment variables
- [ ] Configure MongoDB connection string
- [ ] Generate secure JWT secret
- [ ] Update CORS allowed origins
- [ ] Enable HTTPS/SSL
- [ ] Configure rate limiting
- [ ] Set up logging and monitoring
- [ ] Configure backup strategy

### Frontend Preparation

- [ ] Update API URL to production
- [ ] Build production bundle
- [ ] Configure CDN (if applicable)
- [ ] Set up SSL certificate
- [ ] Configure caching headers
- [ ] Optimize assets
- [ ] Test production build locally

---

## 🔧 Backend Deployment

### 1. Environment Configuration

Create `.env` file in `backend/` directory:

```env
# Server Configuration
PORT=14888
NODE_ENV=production

# MongoDB Configuration
MONGODB_BASE_URL=mongodb://username:password@your-mongo-host:27017
MONGODB_AUTH_SOURCE=admin

# JWT Configuration
JWT_SECRET=your-super-secure-random-string-min-32-characters
JWT_EXPIRE=30d

# Frontend URL (for CORS)
FRONTEND_URL=https://kanban.quantanova.ai
```

### 2. Install Dependencies

```bash
cd backend
npm install --production
```

### 3. Build & Start

```bash
# Start with PM2 (recommended)
pm2 start server.js --name "kanban-backend" --env production

# Or use npm
npm start
```

### 4. PM2 Configuration (Recommended)

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'kanban-backend',
    script: './server.js',
    instances: 2,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 14888
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
```

Start with PM2:

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### 5. Nginx Configuration

Create `/etc/nginx/sites-available/bffkanban.quantanova.ai`:

```nginx
server {
    listen 80;
    server_name bffkanban.quantanova.ai;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name bffkanban.quantanova.ai;

    # SSL Configuration
    ssl_certificate /path/to/ssl/cert.pem;
    ssl_certificate_key /path/to/ssl/key.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Proxy to Node.js backend
    location / {
        proxy_pass http://localhost:14888;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # Health check endpoint
    location /health {
        proxy_pass http://localhost:14888/health;
        access_log off;
    }
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/bffkanban.quantanova.ai /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## 🎨 Frontend Deployment

### 1. Environment Configuration

Create `.env.production` file in `frontend/` directory:

```env
VITE_API_URL=https://bffkanban.quantanova.ai/api
```

### 2. Build Production Bundle

```bash
cd frontend
npm install
npm run build
```

This creates an optimized production build in `frontend/dist/`.

### 3. Deploy to Web Server

#### Option A: Nginx (Recommended)

Create `/etc/nginx/sites-available/kanban.quantanova.ai`:

```nginx
server {
    listen 80;
    server_name kanban.quantanova.ai;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name kanban.quantanova.ai;

    # SSL Configuration
    ssl_certificate /path/to/ssl/cert.pem;
    ssl_certificate_key /path/to/ssl/key.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Root directory
    root /var/www/kanban.quantanova.ai/dist;
    index index.html;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Gzip Compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json application/javascript;

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # SPA routing - serve index.html for all routes
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API proxy (optional, if not using direct API calls)
    location /api {
        proxy_pass https://bffkanban.quantanova.ai/api;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Deploy files:

```bash
# Create directory
sudo mkdir -p /var/www/kanban.quantanova.ai

# Copy build files
sudo cp -r frontend/dist/* /var/www/kanban.quantanova.ai/

# Set permissions
sudo chown -R www-data:www-data /var/www/kanban.quantanova.ai
sudo chmod -R 755 /var/www/kanban.quantanova.ai
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/kanban.quantanova.ai /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### Option B: Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
cd frontend
vercel --prod
```

#### Option C: Netlify

```bash
# Install Netlify CLI
npm i -g netlify-cli

# Deploy
cd frontend
netlify deploy --prod --dir=dist
```

---

## 🔐 SSL Certificate Setup

### Using Let's Encrypt (Free)

```bash
# Install Certbot
sudo apt-get update
sudo apt-get install certbot python3-certbot-nginx

# Get certificates
sudo certbot --nginx -d kanban.quantanova.ai
sudo certbot --nginx -d bffkanban.quantanova.ai

# Auto-renewal (already configured by certbot)
sudo certbot renew --dry-run
```

---

## 🗄️ MongoDB Setup

### 1. Secure MongoDB

```javascript
// Connect to MongoDB
mongosh

// Create admin user
use admin
db.createUser({
  user: "admin",
  pwd: "secure_password_here",
  roles: ["root"]
})

// Enable authentication in /etc/mongod.conf
security:
  authorization: enabled
```

### 2. Create Application User

```javascript
use admin
db.createUser({
  user: "kanban_app",
  pwd: "secure_app_password",
  roles: [
    { role: "readWrite", db: "admin" },
    { role: "dbAdmin", db: "admin" }
  ]
})
```

### 3. Configure Firewall

```bash
# Allow MongoDB port only from backend server
sudo ufw allow from BACKEND_SERVER_IP to any port 27017
```

---

## 📊 Monitoring & Logging

### 1. PM2 Monitoring

```bash
# View logs
pm2 logs kanban-backend

# Monitor resources
pm2 monit

# View status
pm2 status
```

### 2. Nginx Logs

```bash
# Access logs
tail -f /var/log/nginx/access.log

# Error logs
tail -f /var/log/nginx/error.log
```

### 3. Application Logs

Backend logs are stored in `backend/logs/`:
- `err.log` - Error logs
- `out.log` - Standard output
- `combined.log` - Combined logs

---

## 🔄 Continuous Deployment

### GitHub Actions Example

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [ main ]

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Deploy Backend
        uses: appleboy/ssh-action@master
        with:
          host: ${{ secrets.SERVER_HOST }}
          username: ${{ secrets.SERVER_USER }}
          key: ${{ secrets.SSH_PRIVATE_KEY }}
          script: |
            cd /var/www/kanban-backend
            git pull origin main
            npm install --production
            pm2 restart kanban-backend

  deploy-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Build Frontend
        run: |
          cd frontend
          npm install
          npm run build
      
      - name: Deploy to Server
        uses: appleboy/scp-action@master
        with:
          host: ${{ secrets.SERVER_HOST }}
          username: ${{ secrets.SERVER_USER }}
          key: ${{ secrets.SSH_PRIVATE_KEY }}
          source: "frontend/dist/*"
          target: "/var/www/kanban.quantanova.ai/"
```

---

## 🧪 Post-Deployment Testing

### 1. Health Check

```bash
curl https://bffkanban.quantanova.ai/health
```

Expected response:
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2026-02-12T18:00:00.000Z"
}
```

### 2. API Test

```bash
curl -X POST https://bffkanban.quantanova.ai/api/auth/login \
  -H "Content-Type: application/json" \
  -H "x-company-name: testcompany" \
  -d '{"email":"test@example.com","password":"password123"}'
```

### 3. Frontend Test

Visit https://kanban.quantanova.ai and verify:
- [ ] Page loads correctly
- [ ] Login works
- [ ] API calls succeed
- [ ] SSL certificate is valid
- [ ] No console errors

---

## 🔧 Troubleshooting

### Backend Issues

**Problem**: Server not starting
```bash
# Check logs
pm2 logs kanban-backend

# Check port availability
sudo netstat -tulpn | grep 14888

# Restart service
pm2 restart kanban-backend
```

**Problem**: MongoDB connection failed
```bash
# Test MongoDB connection
mongosh "mongodb://username:password@host:27017/admin"

# Check MongoDB status
sudo systemctl status mongod
```

### Frontend Issues

**Problem**: API calls failing
- Check CORS configuration in backend
- Verify API URL in frontend `.env.production`
- Check browser console for errors

**Problem**: 404 on page refresh
- Ensure Nginx `try_files` directive is configured
- Verify SPA routing is enabled

### SSL Issues

**Problem**: Certificate errors
```bash
# Renew certificates
sudo certbot renew

# Check certificate expiry
sudo certbot certificates
```

---

## 📈 Performance Optimization

### Backend

1. **Enable Compression**
   - Already configured in Nginx

2. **Database Indexing**
   ```javascript
   // Add indexes for frequently queried fields
   db.kanban_boards.createIndex({ owner: 1 })
   db.kanban_cards.createIndex({ board: 1, list: 1 })
   ```

3. **Connection Pooling**
   - Already configured (2-10 connections per tenant)

### Frontend

1. **Code Splitting**
   - Already implemented with Vite

2. **Asset Optimization**
   - Images compressed
   - Gzip enabled in Nginx

3. **CDN** (Optional)
   - Use Cloudflare or similar for static assets

---

## 🔒 Security Checklist

- [ ] HTTPS enabled with valid SSL certificate
- [ ] Strong JWT secret (min 32 characters)
- [ ] MongoDB authentication enabled
- [ ] Firewall configured
- [ ] Rate limiting enabled (1000 req/15min)
- [ ] Security headers configured
- [ ] CORS properly configured
- [ ] Environment variables secured
- [ ] Regular backups configured
- [ ] Monitoring and alerting set up

---

## 📞 Support

For deployment issues:
- Check server logs: `pm2 logs kanban-backend`
- Check Nginx logs: `tail -f /var/log/nginx/error.log`
- Verify environment variables
- Test MongoDB connection
- Check firewall rules

---

**Production URLs**:
- Frontend: https://kanban.quantanova.ai
- Backend: https://bffkanban.quantanova.ai
- Health: https://bffkanban.quantanova.ai/health

**Last Updated**: 2026-02-12  
**Version**: 1.0.0
