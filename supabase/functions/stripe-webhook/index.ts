import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import Stripe from 'https://esm.sh/stripe@11.1.0';

// Inicializa Stripe con tu clave secreta
const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2022-11-15',
  httpClient: Stripe.createFetchHttpClient(),
});

// Mapeo de los IDs de tus precios en Stripe a los nombres de tus planes
const productToPlanMap = {
  // ATENCIÓN: Reemplaza con tus IDs de Precios de Stripe
  'price_1P5gUeGowZwzTW7QvY7gSO7g': 'basico',      // ID del Precio del Plan Básico
  'price_1P5gUeGowZwzTW7QvY7gSO7g': 'avanzado',  // ID del Precio del Plan Avanzado
};

serve(async (req) => {
  const signature = req.headers.get('Stripe-Signature');
  const body = await req.text();

  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature!,
      Deno.env.get('STRIPE_WEBHOOK_SIGNING_SECRET')!
    );
  } catch (err) {
    console.error(err.message);
    return new Response(err.message, { status: 400 });
  }

  // Manejar el evento 'checkout.session.completed'
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    
    // Extraer el ID de usuario de Supabase
    const userId = session.client_reference_id;
    if (!userId) {
      console.error('Error: No se encontró client_reference_id en la sesión de Stripe.');
      return new Response('Webhook Error: Missing user ID', { status: 400 });
    }

    // Obtener el ID del producto comprado
    const lineItems = await stripe.checkout.sessions.listLineItems(session.id);
    const priceId = lineItems.data[0].price.id;
    const newPlan = productToPlanMap[priceId];

    if (!newPlan) {
      console.error(`Error: ID de precio de Stripe no reconocido: ${priceId}`);
      return new Response('Webhook Error: Unrecognized plan', { status: 400 });
    }

    try {
      // Crear un cliente de Supabase con rol de servicio para actualizar la base de datos
      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
      );
      
      // Actualizar el plan del usuario y el ID de cliente de Stripe
      const { error } = await supabaseAdmin
        .from('app_saas_users')
        .update({ 
            subscription_plan: newPlan,
            stripe_customer_id: session.customer 
        })
        .eq('id', userId);

      if (error) {
        throw error;
      }
      
      console.log(`Plan actualizado a '${newPlan}' para el usuario ${userId}`);

    } catch (dbError) {
      console.error('Error de base de datos:', dbError.message);
      return new Response(`Database Error: ${dbError.message}`, { status: 500 });
    }
  }

  return new Response(JSON.stringify({ received: true }), { status: 200 });
});