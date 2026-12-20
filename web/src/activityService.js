export const emptyActivity = () => ({
  waterMl: 0,
  workoutsLogged: 0,
  workoutEntries: [],
  mealEntries: [],
  waterEntries: [],
  foodOrders: [],
});

export async function loadAccountActivity(client) {
  if (!client) throw new Error("A conexão com a conta não está configurada.");
  const { data, error } = await client.rpc("get_fortalfy_activity");
  if (error) throw error;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("O servidor retornou um formato de atividade inválido.");
  }
  const tracking = await client.rpc("get_fortalfy_nutrition_tracking");
  if (tracking.error) {
    if (["PGRST202", "42883"].includes(tracking.error.code)) {
      return {
        ...data,
        ...emptyTracking(),
        trackingError: "Aplique FORTALFY_NUTRITION_TRACKING_V3.sql para ativar o histórico de água e pedidos entregues.",
      };
    }
    throw tracking.error;
  }
  if (!tracking.data || typeof tracking.data !== "object" || Array.isArray(tracking.data)) {
    throw new Error("O servidor retornou um formato de acompanhamento nutricional inválido.");
  }
  return { ...data, ...tracking.data };
}

export async function recordAccountActivity(client, kind, detail = null) {
  if (!client) throw new Error("A conexão com a conta não está configurada.");
  const { data, error } = await client.rpc("record_fortalfy_activity", {
    p_kind: kind,
    p_detail: detail,
  });
  if (error) throw error;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("O servidor não confirmou a gravação da atividade.");
  }
  return data;
}

const emptyTracking = () => ({ waterEntries: [], foodOrders: [] });

export async function recordWaterIntake(client, amountMl) {
  if (!client) throw new Error("A conexão com a conta não está configurada.");
  if (!Number.isInteger(amountMl) || amountMl < 50 || amountMl > 2000) {
    throw new Error("Informe uma quantidade de água entre 50 e 2.000 ml.");
  }
  const { data, error } = await client.rpc("record_fortalfy_water", { p_amount_ml: amountMl });
  if (error) throw error;
  if (!data || typeof data !== "object" || Array.isArray(data)
    || !data.entry || typeof data.entry !== "object" || Array.isArray(data.entry)) {
    throw new Error("O servidor não confirmou o registro de água.");
  }
  return data;
}

export async function loadClientNutritionActivity(client, clientId, from, to) {
  if (!client || !clientId) throw new Error("Não foi possível identificar o cliente.");
  const { data, error } = await client.rpc("get_fortalfy_client_nutrition", {
    p_client_id: clientId,
    p_from: from,
    p_to: to,
  });
  if (error) throw error;
  if (!data || typeof data !== "object" || Array.isArray(data)
    || !Array.isArray(data.mealEntries) || !Array.isArray(data.waterEntries) || !Array.isArray(data.foodOrders)) {
    throw new Error("O servidor retornou um relatório nutricional inválido.");
  }
  return data;
}
