
const categories = [
  {
    nom: "Sport et mouvement",
    description: "Natation, vélo, danse et marche",
    image: "https://images.unsplash.com/photo-1530549387789-4c1017266635?w=800"
  },
  {
    nom: "Voyages et expériences",
    description: "Égypte, Italie et montgolfière",
    image: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800"
  },
  {
    nom: "Relations",
    description: "Famille et sociabilisation",
    image: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800"
  },
  {
    nom: "Moi",
    description: "Beauté, repos et Sada9a",
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800"
  },
  {
    nom: "Argent et achats",
    description: "Épargne et projets d'achat",
    image: "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=800"
  },
  {
    nom: "Apprentissage",
    description: "Intelligence artificielle",
    image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800"
  },
  {
    nom: "Maison",
    description: "Aménagement de la chambre",
    image: "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=800"
  }
];

const grille = document.getElementById("cartes");

categories.forEach(categorie => {
  const carte = document.createElement("article");
  carte.className = "carte";

  carte.innerHTML = `
    <img src="${categorie.image}"
         alt="${categorie.nom}"
         loading="lazy">
    <div class="contenu">
      <h3>${categorie.nom}</h3>
      <p>${categorie.description}</p>
      <p>Progression : 0 %</p>
      <div class="progression">
        <div class="epargne"></div>
      </div>
    </div>
  `;

  grille.appendChild(carte);
});
