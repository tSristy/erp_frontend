Deploy publish next js app in server
1. Configure Next.js
Open next.config.js (or next.config.ts) and add:
js
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
};

module.exports = nextConfig;
2. Build your project locally
Run:
bash
npm run build
Next.js will generate:
.next/
  standalone/
    server.js
    node_modules/
    .next/
  static/
  server/
3. Prepare deployment files
You need to copy the static assets into the standalone folder.
Run:
bash
cp -r .next/static .next/standalone/.next/

If you use a public folder:
bash
cp -r public .next/standalone/
Your deployment package is now:
.next/standalone/
├── server.js
├── node_modules/
├── .next/
│   └── static/
└── public/
4. Upload to your server
Upload only the .next/standalone directory contents to your server.
For example:
bash
scp -r .next/standalone/* user@YOUR_SERVER_IP:/var/www/myapp/
You don't need to upload:
Source code (app, pages, components)
package.json
package-lock.json
Development dependencies
Original project files
5. Run on your server
Make sure your server has a compatible Node.js version installed.
bash
cd /var/www/myapp
PORT=3000 HOSTNAME=0.0.0.0 node server.js
Your application will run on port 3000.

6. Keep it running with PM2
Install PM2:
bash
npm install -g pm2
Start your application:
bash
pm2 start server.js --name my-next-app
pm2 save
pm2 startup

if I use nginx

If you use Nginx + Next.js Standalone, you can deploy only the production build to your Ubuntu VPS without uploading your source code.
The architecture will look like this:
User / Browser
https://example.com 
Nginx
Port 80 / 443 — Reverse Proxy
Next.js Standalone
Node.js — Port 3000
1. Configure Next.js
In next.config.js:
js
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
};

module.exports = nextConfig;
2. Build locally

bash
npm run build
Copy static files:

bash
cp -r .next/static .next/standalone/.next/
If you have a public directory:

bash
cp -r public .next/standalone/
3. Upload production files
From your local machine:

bash
scp -r .next/standalone/* root@YOUR_SERVER_IP:/var/www/myapp/
Your server directory:
/var/www/myapp/
├── server.js
├── node_modules/
├── .next/
│   ├── static/
│   └── server/
└── public/


4. Run Next.js using PM2
On your Ubuntu server:
bash
npm install -g pm2
Start the application:
bash
cd /var/www/myapp
PORT=3000 HOSTNAME=127.0.0.1 pm2 start server.js --name myapp
Save PM2 configuration:
bash
pm2 save
pm2 startup
5. Configure Nginx
Create a configuration:
bash
sudo nano /etc/nginx/sites-available/myapp
Add:
server {
    listen 80;
    server_name example.com www.example.com;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
Replace example.com with your domain.
Enable the configuration:
bash
sudo ln -s /etc/nginx/sites-available/myapp /etc/nginx/sites-enabled/
Test Nginx:
bash
sudo nginx -t
Reload:
bash
sudo systemctl reload nginx
6. Enable SSL (HTTPS)
Install Certbot:
bash
sudo apt install certbot python3-certbot-nginx
Generate SSL:
bash
sudo certbot --nginx -d example.com -d www.example.com
Your website will now be available at:
https://example.com
7. Updating your application
Whenever you make changes locally:
bash
npm run build
cp -r .next/static .next/standalone/.next/
Upload the new production files, then restart:
bash
pm2 restart myapp
My recommended deployment structure
Local Computer
    |
    | npm run build
    |
    v
.next/standalone
    |
    | SCP upload
    |
    v
Ubuntu VPS
    |
    ├── /var/www/myapp/
    |       ├── server.js
    |       ├── .next/
    |       └── node_modules/
    |
    ├── PM2 (Port 3000)
    |
    └── Nginx (Port 80/443)
