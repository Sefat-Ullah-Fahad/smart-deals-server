
require('dotenv').config()

const express = require('express');
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express()
const port = process.env.PORT || 4000

// ----------------
const admin = require("firebase-admin");

const serviceAccount = require("./smart-deals-firbase-key.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});







console.log(process.env.DB_USER)

// middleware 
app.use(cors())
app.use(express.json())

const logger = (req, res, next) => {
    console.log('logging info')
    next()
}

const verifyFireBaseToken = (req, res, next) => {
    console.log('in the verify middleware', req.headers.authorization)
    if(!req.headers.authorization) {
        // do not allow to go
        return res.status(401).send({message: 'unauthorized'})
    }
    const token = req.headers.authorization.split(' ')[1]
    if(!token) {
        return res.status(401).send({message: 'unauthorized access'})
    }

    // verify id token


    // 
    next()
}


// const uri = "mongodb+srv://smartdbUser:cUPId7xlrQlm6U8m@cluster0.okhtwbu.mongodb.net/?appName=Cluster0";


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.okhtwbu.mongodb.net/?appName=Cluster0`



const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});






app.get('/', (req, res) => {
    res.send('Smart server is running')
})


async function run () {
    try{
        await client.connect()

        const db = client.db('smart_db')
        const productsCollection = db.collection('products')
        const bidsCollection = db.collection('bids')
        const usersCollection = db.collection('users')

        // user API
        app.post('/users', async (req, res)=> {
            const newUser = req.body

            // chick email
            const email = req.body.email
            const query = {email: email}
            const existingUser = await usersCollection.findOne(query)
            if(existingUser){
                res.send({message: 'user already exits. do not need to insert aging'})
            }
            else{
                  const result = await usersCollection.insertOne(newUser)
            res.send(result)
            }



          
        })



        
        // product API
        app.get('/products', async (req, res) => {

            // const projectFields = {title: 1, price_min: 1, price_max: 1, image: 1}
            // const cursor = productsCollection.find().sort({price_min: -1}).limit(5).project(projectFields)

            console.log(req.query)
            const email = req.query.email
            const query = {}
            if(email){
                query.email = email
            }


            const cursor = productsCollection.find(query)
            const result = await cursor.toArray()
            res.send(result)
        })



        // Latest Product
        app.get('/latest-Product', async (req, res) => {
            const cursor = productsCollection.find().sort({created_at: -1}).limit(6)
            const result = await cursor.toArray()
            res.send(result)
        })





        // get by id
        app.get('/products/:id', async (req,res) => {
            const id = req.params.id
            const query = {_id: new ObjectId(id) }
            const result = await productsCollection.findOne(query)
            res.send(result)
        })


        // post
        app.post('/products', async (req, res) => {
            const newProduct = req.body
            const result = await productsCollection.insertOne(newProduct)
            res.send(result)
        })

        



        // update 
        app.patch('/products/:id', async (req, res) => {
            const id = req.params.id
            const updatedProduct = req.body
            const query = {_id: new ObjectId(id)}
            const update = {
                $set: updatedProduct
            }
            const result = await productsCollection.updateOne(query, update)
            res.send(result)
        })



        // delete 
        app.delete('/products/:id', async (req, res) => {
            const id = req.params.id
            const  query = {_id: new ObjectId(id)}
            const result = await productsCollection.deleteOne(query)
            res.send(result)
        })


        // bids related API
        app.get('/bids', logger, verifyFireBaseToken, async (req, res) => {
            // console.log('headers', req.headers)
            const email = req.query.email
            const query = {}
            if(email) {
                query.buyer_email = email
            }

            const cursor = bidsCollection.find(query)
            const result = await cursor.toArray()
            res.send(result)
        }) 


        // BID Products
        app.get('/products/bids/:productId', async (req, res) => {
            const productId = req.params.productId
            console.log(productId)
            const query = {product: productId}
            const cursor = bidsCollection.find(query).sort({bid_price: -1})
            const result = await cursor.toArray()
            console.log(result)
            res.send(result)
    
        })


        // user bids
        app.get ('/bids', async (req, res) => {

            const query = {}
            if(query.email) {
                query.buyer_email = email
            }

            const cursor = bidsCollection.find()
            const result = await cursor.toArray()
            res.send(result)
        })

        // delete bids
        app.delete('/bids/:id', async(req, res) => {
            const id = req.params.id
            const query = {_id: new ObjectId(id)}
            const result = await bidsCollection.deleteOne(query)
            res.send(result)
        })








        // post
        app.post('/bids', async (req, res) => {
            const newBids = req.body
            console.log(req.body)
            const result = await bidsCollection.insertOne(newBids)
            res.send(result)
            
        })


       




        await client.db('admin').command({ping: 1})
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    }
    finally{

    }
}
run().catch(console.dir)


app.listen(port, () => {
    console.log(`Smart server is running on port:  ${port}`)
})



// client.connect() 
// .then(() => {
//     app.listen(port, () => {
//     console.log(`Smart server is running now on port:  ${port}`)
// })
// })
// .catch(console.dir)