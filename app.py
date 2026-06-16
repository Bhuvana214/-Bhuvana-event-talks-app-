import xml.etree.ElementTree as ET
import requests
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, send_from_directory
import os

app = Flask(__name__, static_folder='static', template_folder='templates')

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def parse_release_notes():
    try:
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
    except Exception as e:
        raise Exception(f"Failed to fetch release notes: {str(e)}")

    try:
        # Parse XML
        # Atom feed namespace
        root = ET.fromstring(response.content)
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        updates = []
        
        # Loop over entries
        for entry in root.findall('atom:entry', ns):
            date_str = entry.find('atom:title', ns).text
            
            # Extract link
            link_elem = entry.find("atom:link[@rel='alternate']", ns)
            link_href = link_elem.attrib['href'] if link_elem is not None else "https://cloud.google.com/bigquery/docs/release-notes"
            
            content_elem = entry.find('atom:content', ns)
            if content_elem is None or not content_elem.text:
                continue
                
            soup = BeautifulSoup(content_elem.text, 'html.parser')
            
            # Make sure all links in the content open in a new tab
            for a in soup.find_all('a'):
                a['target'] = '_blank'
                a['rel'] = 'noopener noreferrer'
                # Convert relative links to absolute if needed
                if a.get('href', '').startswith('/'):
                    a['href'] = 'https://docs.cloud.google.com' + a['href']
            
            headers = soup.find_all('h3')
            if not headers:
                # Fallback if there are no headers
                plain_text = soup.get_text().strip()
                updates.append({
                    'id': entry.find('atom:id', ns).text if entry.find('atom:id', ns) is not None else date_str,
                    'date': date_str,
                    'type': 'Update',
                    'html': str(soup),
                    'text': plain_text,
                    'link': link_href
                })
                continue
                
            for i, header in enumerate(headers):
                update_type = header.get_text().strip()
                
                # Gather siblings until the next h3
                siblings_html = []
                sibling = header.next_sibling
                while sibling and sibling.name != 'h3':
                    if sibling.name in ['p', 'ul', 'ol', 'div', 'pre', 'code']:
                        siblings_html.append(str(sibling))
                    sibling = sibling.next_sibling
                
                html_content = "\n".join(siblings_html)
                plain_text = BeautifulSoup(html_content, 'html.parser').get_text().strip()
                
                updates.append({
                    'id': f"{date_str}-{update_type}-{i}",
                    'date': date_str,
                    'type': update_type,
                    'html': html_content,
                    'text': plain_text,
                    'link': link_href
                })
                
        return updates
    except Exception as e:
        raise Exception(f"Failed to parse XML: {str(e)}")

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    try:
        notes = parse_release_notes()
        return jsonify({'success': True, 'data': notes})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    # Running on port 5000
    app.run(host='127.0.0.1', port=5000, debug=True)
