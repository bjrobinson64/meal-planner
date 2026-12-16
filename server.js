const express = require('express');
const app = express();
const port = 3000;
const meals =[
    {name: 'Pot Roast'},
    {name: 'Steak, rice, and Cheese'},
    {name: 'Pizza'}
];

app.get('/', (req, res) => {
    res.send(`Meal planner running at http://localhost:${port}`);
});

app.get('/api/meals', (req, res) => {
    res.json(meals);
});


app.listen(port, () => {
    console.log(`Example app listening on port ${port}`);
});