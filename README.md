# GitHub Profile Analyzer API

A production-ready REST API built with Node.js, Express, and MySQL that fetches GitHub profile data, calculates insights (like total stars and most used languages), and stores the results in a database.

## How to setup locally (step by step)

1. **Clone the repository or navigate to the project directory:**
   ```bash
   cd Educase
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Setup MySQL Database:**
   - Make sure you have MySQL installed and running.
   - Run the SQL script to create the database and table:
     ```bash
     mysql -u root -p < schema.sql
     ```
     (Enter your MySQL password when prompted).

4. **Environment Variables:**
   - Copy the `.env.example` file to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Edit the `.env` file and put your MySQL credentials.

5. **Start the server:**
   - For development (with nodemon):
     ```bash
     npm run dev
     ```
   - For production:
     ```bash
     npm start
     ```

## All environment variables explained

- `PORT`: The port on which the Express server will run (default is 3000).
- `DB_HOST`: The host of your MySQL database (e.g., localhost).
- `DB_USER`: Your MySQL username (e.g., root).
- `DB_PASSWORD`: Your MySQL password.
- `DB_NAME`: The name of the MySQL database (e.g., github_analyzer).
- `GITHUB_TOKEN` (Optional): A GitHub Personal Access Token. This is highly recommended to avoid GitHub's unauthenticated API rate limits (60 requests per hour).

## All API endpoints

### 1. Analyze Profile
- **Method:** `POST`
- **Endpoint:** `/api/profiles/analyze/:username`
- **Description:** Fetches profile from GitHub API, calculates stats, stores in MySQL, and returns the data. Uses cache if analyzed less than 1 hour ago.
- **Example Request:**
  ```bash
  curl -X POST http://localhost:3000/api/profiles/analyze/torvalds
  ```
- **Example Response:**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "username": "torvalds",
      "name": "Linus Torvalds",
      "public_repos": 6,
      "total_stars": 150000,
      "most_used_languages": "[{\"language\":\"C\",\"count\":5}]"
    },
    "message": "Profile analyzed and saved successfully"
  }
  ```

### 2. Get All Profiles
- **Method:** `GET`
- **Endpoint:** `/api/profiles`
- **Description:** Retrieves all analyzed profiles from the database.
- **Example Request:**
  ```bash
  curl http://localhost:3000/api/profiles
  ```
- **Example Response:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": 1,
        "username": "torvalds",
        "name": "Linus Torvalds"
      }
    ],
    "message": "Profiles retrieved successfully"
  }
  ```

### 3. Get Single Profile
- **Method:** `GET`
- **Endpoint:** `/api/profiles/:username`
- **Description:** Retrieves a specific profile from the database by username.
- **Example Request:**
  ```bash
  curl http://localhost:3000/api/profiles/torvalds
  ```
- **Example Response:**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "username": "torvalds",
      "name": "Linus Torvalds"
    },
    "message": "Profile retrieved successfully"
  }
  ```

### 4. Delete Profile
- **Method:** `DELETE`
- **Endpoint:** `/api/profiles/:username`
- **Description:** Deletes a profile from the database.
- **Example Request:**
  ```bash
  curl -X DELETE http://localhost:3000/api/profiles/torvalds
  ```
- **Example Response:**
  ```json
  {
    "success": true,
    "data": {},
    "message": "Profile deleted successfully"
  }
  ```

## How to deploy on Railway or Render for free

### Render
1. Create an account on [Render.com](https://render.com).
2. Create a new "Web Service" and connect your GitHub repository.
3. Choose "Node" as the environment.
4. Set the Build Command to `npm install` and Start Command to `npm start`.
5. Under "Environment", add all your variables from `.env` (excluding `DB_HOST` etc., which will be provided by your Render MySQL instance if you create one, or from another free DB provider like PlanetScale or TiDB).
6. Click "Create Web Service".

### Railway
1. Create an account on [Railway.app](https://railway.app).
2. Create a "New Project" -> "Deploy from GitHub repo".
3. Add a "MySQL" plugin to your project in Railway.
4. Go to your Web app's "Variables" tab and add your MySQL credentials provided by the Railway MySQL plugin (`MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE`) mapped to your `DB_HOST`, `DB_USER` etc.
5. Railway will automatically detect the Node.js project and deploy it.
