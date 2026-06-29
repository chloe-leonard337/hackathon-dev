const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const Stripe = require('stripe');

const stripe = Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_VOTRE_CLE_SECRETE');
const app = express();

app.use(cors());
app.use(express.json());

app.post('/payment-sheet', async (req, res) => {
  try {
    // 1. Creer un customer (ou reutiliser un existant)
    const customer = await stripe.customers.create();

    // 2. Generer une ephemeralKey pour ce customer
    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2024-06-20' }
    );

    // 3. Creer le PaymentIntent (montant en centimes : 500 = 5,00 euros)
    const paymentIntent = await stripe.paymentIntents.create({
      amount: 500,
      currency: 'eur',
      customer: customer.id,
      automatic_payment_methods: { enabled: true },
    });

    res.json({
      paymentIntent: paymentIntent.client_secret,
      ephemeralKey: ephemeralKey.secret,
      customer: customer.id,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || 'pk_test_VOTRE_CLE_PUBLIQUE',
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log('Backend Stripe sur le port ' + PORT));
