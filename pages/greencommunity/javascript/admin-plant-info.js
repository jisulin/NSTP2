import { initializeApp } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js";
import { getFirestore, collection, query, where, getDocs, updateDoc, setDoc, doc, deleteDoc, deleteField } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js";

// Intro overlay animation
document.addEventListener('DOMContentLoaded', () => {
    const introOverlay = document.getElementById('intro-overlay');

    // Remove the intro overlay after animation completes (3.3 seconds total)
    setTimeout(() => {
        if (introOverlay) {
            introOverlay.style.pointerEvents = 'none';
            setTimeout(() => {
                introOverlay.remove();
            }, 300);
        }
    }, 3300);
});

/* Photo / Video toggle
   Guarded to avoid runtime crashes when elements are missing,
   which would prevent the Firestore population logic from running. */
const mediaPlaceholder = document.getElementById('mediaPlaceholder');
const photoBtn = document.getElementById('photoBtn');
const videoBtn = document.getElementById('videoBtn');

let photoSrc = "your-photo.jpg";   // Default placeholder if no plant image is found
const videoSrc = "your-video.mp4";   // Change to your actual video if available

const setMediaPlaceholder = (content) => {
    if (mediaPlaceholder) {
        mediaPlaceholder.innerHTML = content;
    }
};

const setPhotoPlaceholder = (src, alt = 'Plant Photo') => {
    photoSrc = src;
    setMediaPlaceholder(`<img src="${photoSrc}" alt="${alt}" style="width:100%; height:100%; object-fit:cover; border-radius:17px;">`);
};

// Start with the placeholder by default (only if container exists)
if (mediaPlaceholder) {
    setPhotoPlaceholder(photoSrc);
}

if (photoBtn) {
    photoBtn.addEventListener('click', () => {
        setPhotoPlaceholder(photoSrc, 'Plant Photo');
    });
}

if (videoBtn) {
    videoBtn.addEventListener('click', () => {
        setMediaPlaceholder(`
        <video width="100%" height="100%" controls style="border-radius:17px;">
            <source src="${videoSrc}" type="video/mp4">
            Your browser does not support the video tag.
        </video>
    `);
    });
}

function normalizeName(value) {
    return (value || "").toString().replace(/[^a-zA-Z0-9 ]+/g, '').trim();
}

function titleCase(str) {
    return str.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
}

const folderImageFiles = {
    herbs: [
        'akapulko.png', 'aloe vera.jpeg', 'balanoy.png', 'balbaspusa.png', 'bayabas.jpg',
        'chives.jpg', 'cilantro.jpg', 'damong maria.png', 'dill.jpeg', 'ginger.jpeg',
        'gotu kola.jpeg', 'lagundi.jpg', 'mayana.jpg', 'oregano.jpg', 'pandan.png',
        'pansitpansitan.jpg', 'rosemary.jpeg', 'sambong.jpeg', 'serpentina.png',
        'stevia.jpg', 'tanglad.jpeg', 'tarragon.jpg', 'tsaang gubat.png', 'turmeric.jpeg',
        'yerba buena.jpeg'
    ],
    fruits: [
        'Avocado.jpg', 'Balimbing.jpg', 'Banana.jpg', 'Calamansi.jpg', 'Chico.jpg',
        'Dalandan.jpg', 'Dragon Fruit.jpg', 'Durian.jpg', 'Fig - Ficus Carica.jpg',
        'Guava Bayabas.jpg', 'Guyabano.jpg', 'Jackfruit.jpg', 'Lanzones.jpg', 'Manga.jpg',
        'Mulberry.jpg', 'Papaya.jpg', 'Passion Fruit.jpg', 'Rambutan.jpg', 'Santol.jpg',
        'Starfruit.jpg', 'Sugar apple.jpg', 'Tomato.jpg'
    ],
    vegetables: [
        'Ampalaya.jpg', 'Baguio Beans.jpg', 'Bawang.jpg', 'Bell Pepper.jpg', 'Carrot.jpg',
        'Gabi.jpg', 'Kamote.jpg', 'Kangkong.jpg', 'Kintsay.jpg', 'Labanos.jpg',
        'Letsugas.jpg', 'Malunggay.jpg', 'Okra.jpg', 'Patatas.jpg', 'Pechay.jpg',
        'Pipino.jpg', 'Repolyo.jpg', 'Saluyot.jpg', 'Sibuyas Dahon.jpg', 'Sibuyas.jpg',
        'Sili.jpg', 'Sitaw.jpg', 'Snap Beans.jpg', 'Sweet Pea.jpg', 'Talong.jpg'
    ]
};

function findBestMatch(name, fileNames) {
    const normalized = normalizeName(name).toLowerCase();
    if (!normalized) return null;

    const simpleMatch = fileNames.find(file => {
        const base = normalizeName(file.replace(/\.[^.]+$/, '')).toLowerCase();
        return base === normalized || base.includes(normalized) || normalized.includes(base);
    });
    if (simpleMatch) return simpleMatch;

    const score = (a, b) => {
        const m = Math.min(a.length, b.length);
        let dist = 0;
        for (let i = 0; i < m; i += 1) {
            if (a[i] !== b[i]) dist += 1;
        }
        return dist + Math.abs(a.length - b.length);
    };

    const best = fileNames.reduce((bestFile, current) => {
        const currentBase = normalizeName(current.replace(/\.[^.]+$/, '')).toLowerCase();
        const currentScore = score(normalized, currentBase);
        if (!bestFile || currentScore < bestFile.score) {
            return { score: currentScore, file: current };
        }
        return bestFile;
    }, null);

    return best && best.score <= 2 ? best.file : null;
}

function getIconPath(plant) {
    const category = (plant.category || '').toLowerCase();
    let folderKey;

    if (category.includes('herb')) {
        folderKey = 'herbs';
    } else if (category.includes('fruit')) {
        folderKey = 'fruits';
    } else if (category.includes('vegetable')) {
        folderKey = 'vegetables';
    } else {
        return null;
    }

    const folderMap = {
        herbs: '../assets/pics&icon/r.image/herbs.r/',
        fruits: '../assets/pics&icon/r.image/fruits.r/',
        vegetables: '../assets/pics&icon/r.image/vegatables.r/'
    };

    const bestFile = findBestMatch(plant.name, folderImageFiles[folderKey]);
    return bestFile ? folderMap[folderKey] + bestFile : null;
}

const firebaseConfig = {
    apiKey: "AIzaSyCNjcXGW7mvVhjAVcFv8MphD943J2Z6x3w",
    authDomain: "growsauyou.firebaseapp.com",
    projectId: "growsauyou",
    storageBucket: "growsauyou.firebasestorage.app",
    messagingSenderId: "668294542285",
    appId: "1:668294542285:web:5f07bc1f8747a12d3d4a84",
    measurementId: "G-8XMRP43PRP"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let plantData = null;
let plantDocId = null;
let deletedFields = new Set();
let originalData = {};

const fieldConfigs = [
    { id: 'scientific_name', type: 'input', dbKey: 'scientific_name' },
    { id: 'type', type: 'input', dbKey: 'type' },
    { id: 'lifespan', type: 'input', dbKey: 'lifespan' },
    { id: 'category', type: 'input', dbKey: 'category' },
    { id: 'origin', type: 'input', dbKey: 'origin' },
    { id: 'habitat', type: 'input', dbKey: 'habitat' },
    { id: 'sunlight', type: 'input', dbKey: 'sunlight' },
    { id: 'water', type: 'input', dbKey: 'water' },
    { id: 'soil', type: 'input', dbKey: 'soil' },
    { id: 'size', type: 'input', dbKey: 'size' },
    { id: 'bloom', type: 'input', dbKey: 'bloom' },
    { id: 'uses', type: 'input', dbKey: 'uses' },
    { id: 'notes', type: 'input', dbKey: 'notes' },
    { id: 'needs', type: 'textarea', dbKey: 'needs' },
    { id: 'preparation', type: 'textarea', dbKey: 'what-to-do' },
    { id: 'step-by-step', type: 'textarea', dbKey: 'steps' },
    { id: 'where', type: 'input', dbKey: 'where' },
    { id: 'when', type: 'input', dbKey: 'when' },
];

window.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    const plantName = params.get('name');
    const category = params.get('category');

    if (plantName) {
        document.getElementById('name-header').textContent = plantName;
        document.getElementById('name').textContent = plantName;

        try {
            const q = query(collection(db, "plants"), where("name", "==", plantName));
            const snapshot = await getDocs(q);

            // Primary match: exact "name"
            if (!snapshot.empty) {
                plantDocId = snapshot.docs[0].id;
                plantData = snapshot.docs[0].data();
                originalData = { ...plantData };
            } else {
                // Fallback match: case/spacing-insensitive compare on `name`
                const allSnap = await getDocs(collection(db, "plants"));
                const target = normalizeName(plantName).toUpperCase();

                const matchDoc = allSnap.docs.find(d => {
                    const v = d.data()?.name;
                    if (!v) return false;
                    return normalizeName(v).toUpperCase() === target;
                });

                if (matchDoc) {
                    plantDocId = matchDoc.id;
                    plantData = matchDoc.data();
                    originalData = { ...plantData };
                }
            }

            if (plantData) {

                const setText = (id, value) => {
                    const el = document.getElementById(id);
                    if (el) el.textContent = value ?? 'N/A';
                };

                const setHtml = (id, html) => {
                    const el = document.getElementById(id);
                    if (el) el.innerHTML = html ?? 'N/A';
                };

                const titleCaseKey = (key) => {
                    return key
                        .replace(/[-_]/g, ' ')
                        .replace(/\b\w/g, char => char.toUpperCase());
                };

                const formatLines = (value) => {
                    if (value == null) return 'N/A';
                    return String(value)
                        .split(/\r?\n/)
                        .map(line => line.trim())
                        .filter(line => line.length)
                        .join('<br>');
                };

                const formatMapStrings = (value) => {
                    if (typeof value === 'string') return formatLines(value);
                    if (value && typeof value === 'object') {
                        return Object.entries(value)
                            .map(([k, v]) => {
                                if (Array.isArray(v)) {
                                    return `<div><strong>${titleCaseKey(k)}:</strong><ul>${v.map(item => `<li>${formatLines(item)}</li>`).join('')}</ul></div>`;
                                }
                                return `<div><strong>${titleCaseKey(k)}:</strong><br>${formatLines(v)}</div>`;
                            })
                            .join('') || 'N/A';
                    }
                    return 'N/A';
                };

                const formatMapArrays = (value) => {
                    if (Array.isArray(value)) {
                        return `<ul>${value.map(item => `<li>${formatLines(item)}</li>`).join('')}</ul>`;
                    }
                    if (value && typeof value === 'object') {
                        return Object.entries(value)
                            .filter(([, v]) => Array.isArray(v))
                            .map(([k, v]) => `
                                <div><strong>${titleCaseKey(k)}:</strong>
                                    <ul>${v.map(item => `<li>${formatLines(item)}</li>`).join('')}</ul>
                                </div>
                            `)
                            .join('') || 'N/A';
                    }
                    return 'N/A';
                };

                // Populate all plant info fields (admin page uses <span>, not <input>)
                // Reuse the setText/setHtml helpers defined above for this block.

                setText('scientific_name', plantData.scientific_name);
                setText('type', plantData.type);
                setText('lifespan', plantData.lifespan);
                setText('category', plantData.category);
                setText('origin', plantData.origin);
                setText('habitat', plantData.habitat);
                setText('sunlight', plantData.sunlight);
                setText('water', plantData.water);
                setText('soil', plantData.soil);
                setText('size', plantData.size);
                setText('bloom', plantData.bloom);
                setText('uses', plantData.uses);
                setText('notes', plantData.notes);

                setHtml('needs', formatMapStrings(plantData.needs));
                setHtml('preparation', formatMapArrays(plantData['what-to-do']));
                setHtml(
                    'step-by-step',
                    formatMapStrings(plantData['steps'] || plantData['step_by_step'] || plantData['step-by-step'])
                );

                setText('where', plantData.where);
                setText('when', plantData.when);

                // Make fields editable only if inputs exist on this page.
                // Current admin-plant-info.html uses <span>, so this will usually be skipped.
                const hasAnyInput = fieldConfigs.some(cfg => {
                    const el = document.getElementById(cfg.id);
                    return el && el.tagName === 'INPUT';
                });
                if (hasAnyInput) makeFieldsEditable();

                // Update media placeholder with local icon image only
                const imageSource = getIconPath({ name: plantName, category: plantData.category });
                if (imageSource && typeof setPhotoPlaceholder === 'function') {
                    setPhotoPlaceholder(imageSource, plantName);
                }
            }
        } catch (error) {
            console.error("Error fetching plant details:", error);
        }
    }

    // Back to plant list link (avoid accidental mis-routing due to relative-path rewriting)
    const backBtn = document.querySelector('.animated-button.btn-left[href$="admin-index.html"]');
    if (backBtn) {
        const targetUrl = new URL('./admin-index.html', window.location.href);
        if (category) {
            targetUrl.searchParams.set('category', category);
        } else {
            targetUrl.search = '';
        }
        backBtn.href = targetUrl.toString();
    }

    const editBtn = document.getElementById('editBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const deletePlantBtn = document.getElementById('deletePlantBtn');
    const saveBtn = document.getElementById('saveBtn');

    saveBtn.addEventListener('click', () => {
        saveChanges();
    });

    deletePlantBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to delete this plant?')) {
            deleteDoc(doc(db, "plants", plantDocId)).then(() => {
                window.location.href = 'admin-index.html';
            }).catch(error => {
                console.error('Error deleting plant:', error);
                alert('Failed to delete plant.');
            });
        }
    });
});

function makeFieldsEditable() {
    fieldConfigs.forEach(config => {
        const input = document.getElementById(config.id);
        if (!input) return;
        
        // Fields are already input elements, just set up the value
        originalData[config.id] = input.value;
    });
    
    // Attach delete button listeners
    document.querySelectorAll('.delete-field-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const fieldId = btn.dataset.field;
            deletedFields.add(fieldId);
            const wrapper = btn.parentElement;
            wrapper.style.opacity = '0.5';
            wrapper.style.textDecoration = 'line-through';
            const input = document.getElementById(fieldId);
            if (input) input.disabled = true;
        });
    });
    
    // Attach cancel button listener
    const cancelBtn = document.getElementById('cancelBtn');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            location.reload();
        });
    }
}

function saveChanges() {
    const updates = {};
    
    fieldConfigs.forEach(config => {
        if (deletedFields.has(config.id)) {
            return;
        }
        const input = document.getElementById(config.id);
        if (input) {
            updates[config.dbKey || config.id] = input.value;
        }
    });

    const headerName = document.getElementById('name-header')?.textContent?.trim();
    if (headerName && headerName !== '(Name)') {
        updates.name = headerName;
    }

    if (plantDocId) {
        updateDoc(doc(db, "plants", plantDocId), updates).then(() => {
            alert('Changes saved successfully.');
            location.reload();
        }).catch(error => {
            console.error('Error saving changes:', error);
            alert('Failed to save changes.');
        });
        return;
    }

    const createNewPlant = async () => {
        const snapshot = await getDocs(collection(db, "plants"));
        const matched = snapshot.docs
            .map(d => {
                const match = d.id.match(/^plant(?:-|_)(\d+)$/);
                return match ? { id: d.id, num: Number(match[1]) } : null;
            })
            .filter(Boolean);
        const nextIndex = matched
            .map(item => item.num)
            .reduce((max, num) => Math.max(max, num), 0) + 1;
        const useUnderscore = matched.some(item => item.id.startsWith('plant_')) || matched.length === 0;
        const newDocId = useUnderscore ? `plant_${nextIndex}` : `plant-${nextIndex}`;
        await setDoc(doc(db, "plants", newDocId), updates);
        plantDocId = newDocId;
        return newDocId;
    };

    createNewPlant().then((newId) => {
        alert(`Plant saved successfully as ${newId}.`);
        window.location.href = 'admin-index.html';
    }).catch(error => {
        console.error('Error saving new plant:', error);
        alert('Failed to save new plant.');
    });
}
