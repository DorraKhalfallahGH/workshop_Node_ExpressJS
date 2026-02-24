// Importer Express
const express = require('express');

// Créer une instance d'Express
const app = express();

const equipes = require('./equipes.json');
const joueurs = require('./joueurs.json');

const jwt = require('jsonwebtoken');

const SECRET_KEY = 'mySecretKey'; 

const users = [
  { id: 1, username: 'admin', password: '1234' }
];

/**
* Importation du client MongoClient & connexion à la
DB
*/
const MongoClient = require('mongodb').MongoClient;
const url = 'mongodb://localhost:27017';
const dbName = 'bdmonapi';
let db
MongoClient.connect(url, function(err, client) {
console.log("Connexion réussi avec Mongo");
db = client.db(dbName);
});

// Définir un port
const PORT = 82;

//Middleware
app.use(express.json());

// Lancer le serveur
app.listen(PORT, () => {
  console.log(`REST API via ExpressJS`);
});

app.get('/equipes' , (req,res) => {
  //res.send("Liste des Equipes")
  res.status(200).json(equipes)
});

app.get('/equipes/:id' , (req,res) => {
  const id = parseInt (req.params.id)
  const equipe = equipes.find(equipe=> equipe.id === id)
  res.status(200).json(equipe)
});

app.post('/equipes' , (req,res) => {
  equipes.push(req.body)
  res.status(200).json(equipes)
})

app.put('/equipes/:id' , (req,res) => {
  const id = parseInt(req.params.id)
  let equipe = equipes.find(equipe => equipe.id === id)
  equipe.name = req.body.name,
  equipe.country = req.body.country,
  res.status(200).json(equipe)
})

app.delete('/equipes/:id' , (req,res) => {
  const id = parseInt(req.params.id)
  let equipe = equipes.find(equipe => equipe.id === id)
  equipes.splice(equipes.indexOf(equipe),1)
  res.status(200).json(equipes)
})

app.get('/joueurs', (req, res) => {
  res.json(joueurs);
});

app.get('/joueurs/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const joueur = joueurs.find(j => j.id === id);
  if (joueur) res.json(joueur);
  else res.status(404).send("Joueur non trouvé");
});

app.post('/joueurs' , (req,res) => {
  joueurs.push(req.body)
  res.status(200).json(joueurs)
})

app.put('/joueurs/:id' , (req,res) => {
  const id = parseInt(req.params.id)
  let joueur = joueurs.find(joueur => joueur.id === id)
  joueur.idEquipe = req.body.idEquipe,
  joueur.nom = req.body.nom,
  joueur.numero = req.body.numero,
  joueur.poste = req.body.poste,
  res.status(200).json(joueurs)
})

app.delete('/joueurs/:id' , (req,res) => {
  const id = parseInt(req.params.id)
  let joueur = joueurs.find(joueur => joueur.id === id)
  joueurs.splice(joueurs.indexOf(joueur),1)
  res.status(200).json(joueurs)
})

//Route pour afficher les joueurs d’une équipe par id d’équipe
app.get('/equipes/:id/joueurs', (req, res) => {
  const idEquipe = parseInt(req.params.id);
  const joueursEquipe = joueurs.filter(j => j.idEquipe === idEquipe);
  res.json(joueursEquipe);
});

//Route pour afficher l’équipe d’un joueur donné
app.get('/joueurs/:id/equipe', (req, res) => {
  const idJoueur = parseInt(req.params.id);
  const joueur = joueurs.find(j => j.id === idJoueur);
  if (!joueur) return res.status(404).send("Joueur non trouvé");

  const equipe = equipes.find(e => e.id === joueur.idEquipe);
  if (!equipe) return res.status(404).send("Équipe non trouvée");
  
  res.json(equipe);
});

//Route pour chercher un joueur par son nom
app.get('/joueurs/search/:nom', (req, res) => {
  const nom = req.params.nom.toLowerCase();
  const result = joueurs.filter(j => j.nom.toLowerCase().includes(nom));
  res.json(result);
});

//STEP 6
app.get('/equipes', (req,res) => {
db.collection('equipe').find({}).toArray(function(
err, docs) {
if (err) {
console.log(err)
throw err
}
res.status(200).json(docs)
})
})

//STEP 7
app.get('/equipes/:id', async (req,res) => {
const id = parseInt(req.params.id)
try {
const docs = await db.collection('equipe').find({id})
.toArray()
res.status(200).json(docs)
} catch (err) {
console.log(err)
throw err
}
})

//STEP 8 
app.post('/equipes', async (req,res) => {
try {
const equipeData = req.body
const equipe = await db.collection('equipe')
.insertOne(equipeData)
res.status(200).json(equipe)
} catch (err) {
console.log(err)
throw err
}
})

//STEP 9
app.put('/equipes/:id', async (req,res) => {
try {
const id = parseInt(req.params.id)
const replacementEquipe = req.body
const equipe = await db.collection('equipe').
replaceOne({id},replacementEquipe)
res.status(200).json(equipe)
} catch (err) {
console.log(err)
throw err
}
})

//STEP 10
app.delete('/equipes/:id', async (req,res) => {
try {
const id = parseInt(req.params.id)
const equipe = await db.collection('equipe'
).deleteOne({id})
res.status(200).json(equipe)
} catch (err) {
console.log(err)
throw err
}
})

app.post('/login', (req, res) => {
  const { username, password } = req.body;

  const user = users.find(
    u => u.username === username && u.password === password
  );

  if (!user) {
    return res.status(401).json({ message: 'Identifiants incorrects' });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username },
    SECRET_KEY,
    { expiresIn: '1h' }
  );

  res.json({ token });
});

function verifyToken(req, res, next) {
  const token = req.headers['authorization'];

  if (!token) {
    return res.status(403).json({ message: 'Token manquant' });
  }

  jwt.verify(token, SECRET_KEY, (err, decoded) => {
    if (err) {
      return res.status(401).json({ message: 'Token invalide' });
    }
    req.user = decoded;
    next();
  });
}

app.get('/equipes', verifyToken, async (req, res) => {
  const docs = await db.collection('equipe').find({}).toArray();
  res.json(docs);
});
