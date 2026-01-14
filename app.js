// ============================================
// IDEA OS - CORE APPLICATION LOGIC
// ============================================

class IdeaOS {
    constructor() {
        this.notes = [];
        this.groups = [];
        this.sections = [];
        this.selectedNotes = new Set();
        this.currentSection = null;
        this.longPressTimer = null;
        this.longPressDelay = 500; // ms
        
        this.init();
    }

    init() {
        this.loadFromStorage();
        this.setupEventListeners();
        this.render();
    }

    // ============================================
    // STORAGE & PERSISTENCE
    // ============================================

    saveToStorage() {
        const data = {
            notes: this.notes,
            groups: this.groups,
            sections: this.sections,
            currentSection: this.currentSection
        };
        localStorage.setItem('ideaOS', JSON.stringify(data));
    }

    loadFromStorage() {
        try {
            const stored = localStorage.getItem('ideaOS');
            if (stored) {
                const data = JSON.parse(stored);
                this.notes = data.notes || [];
                this.groups = data.groups || [];
                this.sections = data.sections || [];
                this.currentSection = data.currentSection || null;
            }
        } catch (error) {
            console.error('Failed to load from storage:', error);
        }
    }

    // ============================================
    // EVENT LISTENERS
    // ============================================

    setupEventListeners() {
        // Top input area
        const planInput = document.getElementById('planInput');
        const addNoteBtn = document.getElementById('addNoteBtn');

        planInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.createNote(planInput.value.trim());
                planInput.value = '';
            }
        });

        addNoteBtn.addEventListener('click', () => {
            const value = planInput.value.trim();
            if (value) {
                this.createNote(value);
                planInput.value = '';
            } else {
                this.createNote();
            }
        });

        // Sidebar
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('sidebar');
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.toggle('expanded');
        });

        // Add section button
        const addSectionBtn = document.getElementById('addSectionBtn');
        addSectionBtn.addEventListener('click', () => {
            this.createSection();
        });

        // Floating action bar
        const groupBtn = document.getElementById('groupBtn');
        const assignSectionBtn = document.getElementById('assignSectionBtn');
        const deleteBtn = document.getElementById('deleteBtn');

        groupBtn.addEventListener('click', () => {
            this.groupSelectedNotes();
        });

        assignSectionBtn.addEventListener('click', () => {
            this.showSectionDropdown(assignSectionBtn);
        });

        deleteBtn.addEventListener('click', () => {
            this.deleteSelectedNotes();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Escape to deselect
            if (e.key === 'Escape') {
                this.clearSelection();
            }
            // Ctrl/Cmd + A to select all
            if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
                if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
                    e.preventDefault();
                    this.selectAllNotes();
                }
            }
            // Delete key to delete selected
            if (e.key === 'Delete' && this.selectedNotes.size > 0) {
                if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
                    e.preventDefault();
                    this.deleteSelectedNotes();
                }
            }
        });

        // Click outside to deselect
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.note-card') && 
                !e.target.closest('.floating-action-bar') &&
                !e.target.closest('.section-dropdown')) {
                if (!e.ctrlKey && !e.metaKey) {
                    this.clearSelection();
                }
            }
        });
    }

    // ============================================
    // NOTE MANAGEMENT
    // ============================================

    createNote(initialTitle = '') {
        const note = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            title: initialTitle,
            body: '',
            sectionId: this.currentSection,
            groupId: null,
            createdAt: Date.now(),
            updatedAt: Date.now()
        };

        this.notes.push(note);
        this.saveToStorage();
        this.render();

        // Focus the new note
        setTimeout(() => {
            const noteElement = document.querySelector(`[data-note-id="${note.id}"]`);
            if (noteElement) {
                const bodyInput = noteElement.querySelector('.note-card-body');
                if (bodyInput) {
                    bodyInput.focus();
                } else {
                    const titleInput = noteElement.querySelector('.note-card-title');
                    if (titleInput) {
                        titleInput.focus();
                    }
                }
            }
        }, 50);
    }

    updateNote(noteId, updates) {
        const note = this.notes.find(n => n.id === noteId);
        if (note) {
            Object.assign(note, updates);
            note.updatedAt = Date.now();
            this.saveToStorage();
        }
    }

    deleteNote(noteId) {
        this.notes = this.notes.filter(n => n.id !== noteId);
        this.selectedNotes.delete(noteId);
        this.saveToStorage();
        this.render();
        this.updateFloatingActionBar();
    }

    // ============================================
    // SELECTION MANAGEMENT
    // ============================================

    selectNote(noteId, multiSelect = false) {
        if (!multiSelect) {
            this.selectedNotes.clear();
        }
        this.selectedNotes.add(noteId);
        this.render();
        this.updateFloatingActionBar();
    }

    deselectNote(noteId) {
        this.selectedNotes.delete(noteId);
        this.render();
        this.updateFloatingActionBar();
    }

    clearSelection() {
        this.selectedNotes.clear();
        this.render();
        this.updateFloatingActionBar();
    }

    selectAllNotes() {
        const visibleNotes = this.getVisibleNotes();
        visibleNotes.forEach(note => this.selectedNotes.add(note.id));
        this.render();
        this.updateFloatingActionBar();
    }

    getVisibleNotes() {
        if (this.currentSection) {
            return this.notes.filter(n => n.sectionId === this.currentSection);
        }
        return this.notes.filter(n => !n.sectionId);
    }

    // ============================================
    // GROUP MANAGEMENT
    // ============================================

    groupSelectedNotes() {
        if (this.selectedNotes.size < 2) return;

        const group = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            name: 'New Group',
            noteIds: Array.from(this.selectedNotes),
            collapsed: false,
            sectionId: this.currentSection,
            createdAt: Date.now()
        };

        this.groups.push(group);

        // Move notes into group
        this.selectedNotes.forEach(noteId => {
            const note = this.notes.find(n => n.id === noteId);
            if (note) {
                note.groupId = group.id;
            }
        });

        this.clearSelection();
        this.saveToStorage();
        this.render();
    }

    updateGroup(groupId, updates) {
        const group = this.groups.find(g => g.id === groupId);
        if (group) {
            Object.assign(group, updates);
            this.saveToStorage();
            this.render();
        }
    }

    toggleGroup(groupId) {
        const group = this.groups.find(g => g.id === groupId);
        if (group) {
            group.collapsed = !group.collapsed;
            this.saveToStorage();
            this.render();
        }
    }

    deleteGroup(groupId) {
        // Move notes out of group
        this.notes.forEach(note => {
            if (note.groupId === groupId) {
                note.groupId = null;
            }
        });

        this.groups = this.groups.filter(g => g.id !== groupId);
        this.saveToStorage();
        this.render();
    }

    // ============================================
    // SECTION MANAGEMENT
    // ============================================

    createSection() {
        const name = prompt('Section name:');
        if (!name || !name.trim()) return;

        const section = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            name: name.trim(),
            createdAt: Date.now()
        };

        this.sections.push(section);
        this.saveToStorage();
        this.renderSidebar();
    }

    setCurrentSection(sectionId) {
        this.currentSection = sectionId;
        this.saveToStorage();
        this.render();
        this.renderSidebar();
    }

    assignNotesToSection(sectionId) {
        this.selectedNotes.forEach(noteId => {
            const note = this.notes.find(n => n.id === noteId);
            if (note) {
                note.sectionId = sectionId;
            }
        });

        this.clearSelection();
        this.saveToStorage();
        this.render();
    }

    showSectionDropdown(button) {
        const existing = document.querySelector('.section-dropdown');
        if (existing) {
            existing.remove();
        }

        const dropdown = document.createElement('div');
        dropdown.className = 'section-dropdown visible';

        // Option for no section
        const noSectionItem = document.createElement('div');
        noSectionItem.className = 'section-dropdown-item no-section';
        noSectionItem.textContent = 'No Section';
        noSectionItem.addEventListener('click', () => {
            this.assignNotesToSection(null);
            dropdown.remove();
        });
        dropdown.appendChild(noSectionItem);

        // Section options
        this.sections.forEach(section => {
            const item = document.createElement('div');
            item.className = 'section-dropdown-item';
            item.textContent = section.name;
            item.addEventListener('click', () => {
                this.assignNotesToSection(section.id);
                dropdown.remove();
            });
            dropdown.appendChild(item);
        });

        document.body.appendChild(dropdown);

        // Position dropdown
        const rect = button.getBoundingClientRect();
        dropdown.style.bottom = `${window.innerHeight - rect.top + 8}px`;
        dropdown.style.left = `${rect.left + rect.width / 2}px`;
        dropdown.style.transform = 'translateX(-50%)';

        // Close on outside click
        setTimeout(() => {
            document.addEventListener('click', function closeDropdown(e) {
                if (!dropdown.contains(e.target) && e.target !== button) {
                    dropdown.remove();
                    document.removeEventListener('click', closeDropdown);
                }
            }, { once: true });
        }, 0);
    }

    // ============================================
    // RENDERING
    // ============================================

    render() {
        this.renderCanvas();
        this.renderSidebar();
    }

    renderCanvas() {
        const canvas = document.getElementById('canvas');
        canvas.innerHTML = '';

        const visibleNotes = this.getVisibleNotes();
        const visibleGroups = this.groups.filter(g => 
            this.currentSection ? g.sectionId === this.currentSection : !g.sectionId
        );

        // Render ungrouped notes
        const ungroupedNotes = visibleNotes.filter(n => !n.groupId);
        ungroupedNotes.forEach(note => {
            canvas.appendChild(this.createNoteElement(note));
        });

        // Render groups
        visibleGroups.forEach(group => {
            canvas.appendChild(this.createGroupElement(group));
        });

        // Empty state
        if (visibleNotes.length === 0 && visibleGroups.length === 0) {
            const emptyState = document.createElement('div');
            emptyState.className = 'empty-state';
            emptyState.textContent = this.currentSection 
                ? 'No notes in this section yet.'
                : 'Start by adding a plan above.';
            canvas.appendChild(emptyState);
        }
    }

    createNoteElement(note) {
        const card = document.createElement('div');
        card.className = 'note-card';
        card.dataset.noteId = note.id;

        if (this.selectedNotes.has(note.id)) {
            card.classList.add('selected');
        }

        // Title input
        const titleInput = document.createElement('input');
        titleInput.type = 'text';
        titleInput.className = 'note-card-title';
        titleInput.placeholder = 'Title (optional)';
        titleInput.value = note.title || '';
        titleInput.addEventListener('input', (e) => {
            this.updateNote(note.id, { title: e.target.value });
        });
        titleInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                e.target.blur();
            }
        });

        // Body textarea
        const bodyInput = document.createElement('textarea');
        bodyInput.className = 'note-card-body';
        bodyInput.placeholder = 'Write your plan here...';
        bodyInput.value = note.body || '';
        bodyInput.addEventListener('input', (e) => {
            this.updateNote(note.id, { body: e.target.value });
        });

        // Selection handlers
        card.addEventListener('mousedown', (e) => {
            // Don't interfere with text editing
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return;
            }

            const multiSelect = e.ctrlKey || e.metaKey;
            
            if (this.selectedNotes.has(note.id) && multiSelect) {
                this.deselectNote(note.id);
            } else {
                this.selectNote(note.id, multiSelect);
            }
        });

        // Long press detection
        let longPressTimer;
        card.addEventListener('mousedown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return;
            }

            longPressTimer = setTimeout(() => {
                this.selectNote(note.id, true);
            }, this.longPressDelay);
        });

        card.addEventListener('mouseup', () => {
            clearTimeout(longPressTimer);
        });

        card.addEventListener('mouseleave', () => {
            clearTimeout(longPressTimer);
        });

        card.appendChild(titleInput);
        card.appendChild(bodyInput);

        return card;
    }

    createGroupElement(group) {
        const groupDiv = document.createElement('div');
        groupDiv.className = 'note-group';
        groupDiv.dataset.groupId = group.id;

        // Header
        const header = document.createElement('div');
        header.className = 'note-group-header';

        const toggle = document.createElement('button');
        toggle.className = `group-toggle ${group.collapsed ? 'collapsed' : ''}`;
        toggle.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M6 4L10 8L6 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        `;
        toggle.addEventListener('click', () => {
            this.toggleGroup(group.id);
        });

        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.className = 'group-name';
        nameInput.value = group.name;
        nameInput.addEventListener('input', (e) => {
            this.updateGroup(group.id, { name: e.target.value });
        });
        nameInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                e.target.blur();
            }
        });

        header.appendChild(toggle);
        header.appendChild(nameInput);

        // Content
        const content = document.createElement('div');
        content.className = `group-content ${group.collapsed ? 'collapsed' : ''}`;

        const groupNotes = this.notes.filter(n => n.groupId === group.id);
        groupNotes.forEach(note => {
            content.appendChild(this.createNoteElement(note));
        });

        groupDiv.appendChild(header);
        groupDiv.appendChild(content);

        return groupDiv;
    }

    renderSidebar() {
        const sectionList = document.getElementById('sectionList');
        sectionList.innerHTML = '';

        // No section option
        const noSectionItem = document.createElement('div');
        noSectionItem.className = `section-item ${this.currentSection === null ? 'active' : ''}`;
        noSectionItem.textContent = 'All Notes';
        noSectionItem.addEventListener('click', () => {
            this.setCurrentSection(null);
        });
        sectionList.appendChild(noSectionItem);

        // Section items
        this.sections.forEach(section => {
            const item = document.createElement('div');
            item.className = `section-item ${this.currentSection === section.id ? 'active' : ''}`;
            item.textContent = section.name;
            item.addEventListener('click', () => {
                this.setCurrentSection(section.id);
            });
            sectionList.appendChild(item);
        });
    }

    updateFloatingActionBar() {
        const actionBar = document.getElementById('floatingActionBar');
        if (this.selectedNotes.size > 0) {
            actionBar.classList.add('visible');
        } else {
            actionBar.classList.remove('visible');
        }
    }

    deleteSelectedNotes() {
        if (this.selectedNotes.size === 0) return;
        
        if (confirm(`Delete ${this.selectedNotes.size} note(s)?`)) {
            this.selectedNotes.forEach(noteId => {
                this.deleteNote(noteId);
            });
        }
    }
}

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new IdeaOS();
});
