// Global App State
let releaseNotes = [];
let selectedNoteIds = new Set();
let activeFilter = 'all';

// DOM Elements
const btnRefresh = document.getElementById('btn-refresh');
const searchInput = document.getElementById('search-input');
const filterTagsContainer = document.getElementById('filter-tags-container');
const notesList = document.getElementById('notes-list');
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const emptyState = document.getElementById('empty-state');
const btnRetry = document.getElementById('btn-retry');

// Selection Bar Elements
const selectionBar = document.getElementById('selection-bar');
const selectedCountLabel = document.getElementById('selected-count');
const btnClearSelection = document.getElementById('btn-clear-selection');
const btnTweetSelected = document.getElementById('btn-tweet-selected');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const tweetTextarea = document.getElementById('tweet-textarea');
const charCountLabel = document.getElementById('char-count');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCancelTweet = document.getElementById('btn-cancel-tweet');
const btnSubmitTweet = document.getElementById('btn-submit-tweet');

// Toast Container
const toastContainer = document.getElementById('toast-container');

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes();
    
    btnRefresh.addEventListener('click', () => {
        fetchReleaseNotes();
    });
    
    btnRetry.addEventListener('click', () => {
        fetchReleaseNotes();
    });

    searchInput.addEventListener('input', () => {
        renderNotes();
    });

    filterTagsContainer.addEventListener('click', (e) => {
        const tag = e.target.closest('.filter-tag');
        if (!tag) return;
        
        // Remove active class from all tags
        document.querySelectorAll('.filter-tag').forEach(el => el.classList.remove('active'));
        tag.classList.add('active');
        
        activeFilter = tag.dataset.type;
        renderNotes();
    });

    // Selection Bar actions
    btnClearSelection.addEventListener('click', clearAllSelections);
    btnTweetSelected.addEventListener('click', openMultiTweetComposer);

    // Modal actions
    btnCloseModal.addEventListener('click', closeComposerModal);
    btnCancelTweet.addEventListener('click', closeComposerModal);
    btnSubmitTweet.addEventListener('click', publishTweet);

    tweetTextarea.addEventListener('input', () => {
        updateCharCount();
    });
});

// Toast Notification Helper
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconClass = 'fa-check-circle';
    if (type === 'error') iconClass = 'fa-exclamation-circle';
    else if (type === 'warning') iconClass = 'fa-triangle-exclamation';

    toast.innerHTML = `
        <i class="fa-solid ${iconClass}"></i>
        <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
        toast.classList.add('fade-out');
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 4000);
}

// Fetch Release Notes from Flask API
async function fetchReleaseNotes() {
    // Show loading spinner
    btnRefresh.classList.add('loading');
    btnRefresh.disabled = true;
    
    // Set UI states
    loadingState.classList.remove('hidden');
    notesList.classList.add('hidden');
    errorState.classList.add('hidden');
    emptyState.classList.add('hidden');

    try {
        const response = await fetch('/api/release-notes');
        const result = await response.json();
        
        if (result.success) {
            releaseNotes = result.data;
            clearAllSelections();
            renderNotes();
            showToast(`Successfully loaded ${releaseNotes.length} release notes.`);
        } else {
            throw new Error(result.error || 'Failed to fetch release notes.');
        }
    } catch (err) {
        console.error(err);
        errorMessage.textContent = err.message;
        errorState.classList.remove('hidden');
        loadingState.classList.add('hidden');
    } finally {
        btnRefresh.classList.remove('loading');
        btnRefresh.disabled = false;
    }
}

// Render release notes to list
function renderNotes() {
    const searchVal = searchInput.value.toLowerCase().trim();
    
    // Filter logic
    const filtered = releaseNotes.filter(note => {
        // Filter by Type tag
        const matchesType = activeFilter === 'all' || note.type === activeFilter;
        
        // Filter by search keyword
        const matchesSearch = !searchVal || 
            note.date.toLowerCase().includes(searchVal) ||
            note.type.toLowerCase().includes(searchVal) ||
            note.text.toLowerCase().includes(searchVal);
            
        return matchesType && matchesSearch;
    });

    // Clear list
    notesList.innerHTML = '';

    if (filtered.length === 0) {
        loadingState.classList.add('hidden');
        notesList.classList.add('hidden');
        emptyState.classList.remove('hidden');
        return;
    }

    loadingState.classList.add('hidden');
    emptyState.classList.add('hidden');
    notesList.classList.remove('hidden');

    // Generate cards
    filtered.forEach(note => {
        const card = document.createElement('article');
        const isSelected = selectedNoteIds.has(note.id);
        card.className = `note-card ${isSelected ? 'selected' : ''}`;
        card.dataset.id = note.id;

        const typeLower = note.type.toLowerCase();
        
        card.innerHTML = `
            <div class="note-header">
                <div class="header-meta">
                    <span class="type-pill ${typeLower}">${note.type}</span>
                    <span class="note-date"><i class="fa-regular fa-calendar-days"></i> ${note.date}</span>
                </div>
                <div class="card-selectors">
                    <label class="checkbox-container" title="Select for multi-tweet">
                        <input type="checkbox" ${isSelected ? 'checked' : ''} onchange="toggleSelectNote('${note.id}')">
                        <span class="checkmark"></span>
                    </label>
                </div>
            </div>
            <div class="note-content">
                ${note.html || `<p>${note.text}</p>`}
            </div>
            <div class="note-actions">
                <button class="btn btn-tweet" onclick="openComposerModal('${note.id}')">
                    <i class="fa-brands fa-x-twitter"></i> Tweet
                </button>
            </div>
        `;
        
        notesList.appendChild(card);
    });
}

// Check/Uncheck an update
function toggleSelectNote(id) {
    if (selectedNoteIds.has(id)) {
        selectedNoteIds.delete(id);
    } else {
        selectedNoteIds.add(id);
    }
    
    // Update card styling directly without fully re-rendering
    const card = document.querySelector(`.note-card[data-id="${CSS.escape(id)}"]`);
    if (card) {
        card.classList.toggle('selected', selectedNoteIds.has(id));
        const checkbox = card.querySelector('input[type="checkbox"]');
        if (checkbox) checkbox.checked = selectedNoteIds.has(id);
    }
    
    updateSelectionBar();
}

// Update selection bar state
function updateSelectionBar() {
    const size = selectedNoteIds.size;
    selectedCountLabel.textContent = size;
    
    if (size > 0) {
        selectionBar.classList.add('active');
    } else {
        selectionBar.classList.remove('active');
    }
}

// Clear all selections
function clearAllSelections() {
    selectedNoteIds.clear();
    
    // Reset all checkboxes and card styles
    document.querySelectorAll('.note-card').forEach(card => {
        card.classList.remove('selected');
        const cb = card.querySelector('input[type="checkbox"]');
        if (cb) cb.checked = false;
    });
    
    updateSelectionBar();
}

// Twitter Text Length Constraint (Standard URL is counted as 23 characters)
function calculateTwitterLength(text) {
    // Find any HTTP/HTTPS links
    const urlPattern = /https?:\/\/[^\s]+/g;
    const urls = text.match(urlPattern) || [];
    
    // Replace links with 23 placeholder characters (X's standard character count for links)
    let length = text.replace(urlPattern, '').length;
    length += urls.length * 23;
    
    return length;
}

// Helper: Truncate text to fit Twitter limit with link
function truncateTextForTweet(text, limit = 280) {
    // We reserve 23 characters for link plus spacing
    const available = limit - 26; // 23 for link + 3 for spacer/ellipses
    
    if (text.length > available) {
        return text.substring(0, available - 3) + '...';
    }
    return text;
}

// Open Tweet Composer for a single note
function openComposerModal(noteId) {
    const note = releaseNotes.find(n => n.id === noteId);
    if (!note) return;

    // Build tweet content
    const header = `📢 BigQuery [${note.type}] - ${note.date}\n\n`;
    const footer = `\n\nRead more: ${note.link}`;
    
    // Calculate space for snippet
    const fixedCharCount = calculateTwitterLength(header + footer);
    const availableSpace = 280 - fixedCharCount;
    
    let snippet = note.text;
    if (snippet.length > availableSpace) {
        snippet = snippet.substring(0, availableSpace - 3).trim() + "...";
    }
    
    const tweetText = `${header}${snippet}${footer}`;
    
    tweetTextarea.value = tweetText;
    tweetModal.classList.remove('hidden');
    updateCharCount();
}

// Open Tweet Composer for multiple selected notes
function openMultiTweetComposer() {
    if (selectedNoteIds.size === 0) return;
    
    const selectedNotes = releaseNotes.filter(note => selectedNoteIds.has(note.id));
    
    // Sort selected notes by date descending
    selectedNotes.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    let header = `🚀 New #BigQuery Updates (${selectedNotes.length} highlights):\n`;
    let footer = `\nDetails: https://docs.cloud.google.com/bigquery/docs/release-notes`;
    
    let itemLimit = Math.floor((280 - calculateTwitterLength(header + footer)) / selectedNotes.length);
    if (itemLimit < 30) itemLimit = 30; // Min size per line
    
    let listContent = "";
    selectedNotes.forEach(note => {
        let snippet = note.text;
        // Truncate individual items so they fit
        let prefix = `- [${note.type}] `;
        let maxSnippetLen = itemLimit - prefix.length - 2; // allowance
        
        if (snippet.length > maxSnippetLen) {
            snippet = snippet.substring(0, maxSnippetLen - 3).trim() + "...";
        }
        listContent += `${prefix}${snippet}\n`;
    });
    
    let tweetText = `${header}${listContent}${footer}`;
    
    // Fallback truncation if it still exceeds
    if (calculateTwitterLength(tweetText) > 280) {
        const allowedSnippetSpace = 280 - calculateTwitterLength(header + footer) - 5;
        let truncatedList = listContent.substring(0, allowedSnippetSpace) + "...";
        // split by lines to avoid truncated tags where possible
        tweetText = `${header}${truncatedList}${footer}`;
    }
    
    tweetTextarea.value = tweetText;
    tweetModal.classList.remove('hidden');
    updateCharCount();
}

// Update modal character counter
function updateCharCount() {
    const text = tweetTextarea.value;
    const len = calculateTwitterLength(text);
    charCountLabel.textContent = len;
    
    charCountLabel.className = '';
    if (len > 280) {
        charCountLabel.classList.add('danger');
        btnSubmitTweet.disabled = true;
    } else if (len > 250) {
        charCountLabel.classList.add('warning');
        btnSubmitTweet.disabled = false;
    } else {
        btnSubmitTweet.disabled = false;
    }
}

// Close Tweet Modal
function closeComposerModal() {
    tweetModal.classList.add('hidden');
    tweetTextarea.value = '';
}

// Redirect User to Twitter Intent URL
function publishTweet() {
    const text = tweetTextarea.value;
    const length = calculateTwitterLength(text);
    
    if (length > 280) {
        showToast("Tweet is too long! Max 280 characters.", "error");
        return;
    }
    
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(intentUrl, '_blank', 'noopener,noreferrer');
    
    closeComposerModal();
    showToast("Opening Twitter share window...");
}
