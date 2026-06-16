# -Bhuvana-event-talks-app-

A sleek, dark-themed glassmorphic web application built with Python Flask and vanilla HTML, CSS, and JS that fetches, parses, and displays Google Cloud BigQuery release notes. It features a custom preview composer for tweeting individual updates or a combined summary of selected updates.

## Features
*   **Live Feed Parsing**: Fetches the official Atom XML feed and splits it into discrete update items (Features, Changes, Issues, Announcements, etc.).
*   **Search & Filtering**: Real-time keyword search and type filters.
*   **Twitter / X Integration**: Formats updates into 280-character status drafts (respecting link counts) and redirects users to publish via Twitter Web Intents.
*   **Multi-Selection Composer**: Select multiple updates to auto-generate a combined summary tweet.

## Technologies Used
*   **Backend**: Python Flask, Requests, BeautifulSoup4
*   **Frontend**: Plain HTML5, Vanilla CSS3 (Glassmorphism), Vanilla JavaScript, FontAwesome Icons

## Setup & Running Locally
1. Clone the repository and navigate to the project directory.
2. Install the dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the Flask application:
   ```bash
   python app.py
   ```
4. Open your browser and navigate to `http://127.0.0.1:5000`.
