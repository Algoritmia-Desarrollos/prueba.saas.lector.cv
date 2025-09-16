// src/planes.js
import { supabase } from './lib/supabaseClient.js';

// --- ATENCIÓN: REEMPLAZA ESTOS ENLACES CON LOS TUYOS DE STRIPE ---
const stripePaymentLinks = {
  basico: 'https://buy.stripe.com/test_7sY3cv2Mz9sxeJka8h8Vi00',       // Reemplaza con tu link de pago para el Plan Básico
  avanzado: 'https://buy.stripe.com/test_aFa7sL72PdINbx85S18Vi01'     // Reemplaza con tu link de pago para el Plan Avanzado
};
// ----------------------------------------------------------------

document.addEventListener('DOMContentLoaded', async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    // Si no hay usuario, redirigir al login.
    window.location.href = '/login.html';
    return;
  }

  // Obtener el plan actual del usuario
  const { data: profile } = await supabase
    .from('app_saas_users')
    .select('subscription_plan')
    .eq('id', user.id)
    .single();

  const currentPlan = profile?.subscription_plan || 'gratis';

  // Deshabilitar el botón del plan actual
  document.querySelectorAll('[data-plan]').forEach(button => {
      button.disabled = false;
  });
  const currentPlanButton = document.getElementById(`btn-plan-${currentPlan}`);
  if (currentPlanButton) {
      currentPlanButton.textContent = 'Tu Plan Actual';
      currentPlanButton.disabled = true;
      currentPlanButton.classList.add('bg-gray-500', 'cursor-not-allowed');
      currentPlanButton.classList.remove('bg-indigo-600', 'bg-gray-800');
  }

  // Agregar listeners a los botones de suscripción
  const handleSubscription = (planId, buttonElement) => {
    buttonElement.disabled = true;
    buttonElement.textContent = 'Redirigiendo...';
    
    // Construimos la URL de checkout de Stripe, pasando el ID de usuario de Supabase
    // como 'client_reference_id'. Esto es VITAL para identificar al usuario en el webhook.
    const checkoutUrl = `${stripePaymentLinks[planId]}?client_reference_id=${user.id}&prefilled_email=${encodeURIComponent(user.email)}`;
    
    window.location.href = checkoutUrl;
  };

  document.getElementById('btn-plan-basico')?.addEventListener('click', e => handleSubscription('basico', e.currentTarget));
  document.getElementById('btn-plan-avanzado')?.addEventListener('click', e => handleSubscription('avanzado', e.currentTarget));
});