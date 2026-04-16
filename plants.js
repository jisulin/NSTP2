import { initializeApp } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js";
import { getFirestore, collection, getDocs } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js";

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

//DO NOT DELETE THE CONST EVERYONE, ONLY THE BOTTOMN PART TO MODIFY

window.filterPlants = async function(selectedCategory) {
    console.log("Button clicked for:", selectedCategory);

    document.getElementById('category-menu').style.display = 'none';
    document.getElementById('plant-grid').style.display = 'block';
    
    const gridContainer = document.getElementById('grid-container');
    gridContainer.innerHTML = "<p>Searching database...</p>";

    try {
        const querySnapshot = await getDocs(collection(db, "plants"));
        gridContainer.innerHTML = "";

        let foundCount = 0;

        querySnapshot.forEach((doc) => {
            const plant = doc.data();
            console.log("Checking DB Plant:", plant.name, "with category:", plant.category);

            if (plant.category === selectedCategory) {
                foundCount++;
                const card = document.createElement('div');
                card.className = 'mini-card';
                card.innerHTML = `
                    <h3>${plant.name}</h3>
                    <p>${plant.type} | ${plant.lifespan}</p>
                `;
                card.onclick = () => window.showFullDetail(plant);
                gridContainer.appendChild(card);
            }
        });

        if (foundCount === 0) {
            gridContainer.innerHTML = `<p>No plants found for ${selectedCategory}. Check your DB field names!</p>`;
        }

    } catch (error) {
        console.error("Database Error:", error);
        gridContainer.innerHTML = "Error accessing database.";
    }
};

//FULL INFOS DITO FROM THE DATABASE
window.showFullDetail = function(plant) {
    document.getElementById('plant-grid').style.display = 'none';
    document.getElementById('plant-detail').style.display = 'block';

    const detailContent = document.getElementById('detail-content');
    detailContent.innerHTML = `
        <h2>${plant.name}</h2>
        <p><strong>Scientific Name: </strong><i>${plant.scientific_name}</i></p>
        <p><strong>Type:</strong> ${plant.type}</p>
        <p><strong>Lifespan:</strong> ${plant.lifespan}</p>
        <p><strong>Notes:</strong> ${plant.notes}</p>
    `;
};

window.showMenu = function() { //ONCE MA CLICKED ALL PLANTS LALABAS
    document.getElementById('category-menu').style.display = 'flex';
    document.getElementById('category-menu').style.display = 'block';
    document.getElementById('plant-grid').style.display = 'none';
};

window.showGrid = function() { //ONCE CLICKED, ALL DETAILS LALABAS
    document.getElementById('plant-grid').style.display = 'block';
    document.getElementById('plant-detail').style.display = 'none';
};