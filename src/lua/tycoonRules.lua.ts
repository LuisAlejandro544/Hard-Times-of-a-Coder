/**
 * Script Lua 5.4 ejecutado dentro de la máquina virtual WebAssembly (Wasmoon).
 * Implementa las reglas hardcore y realistas del simulador:
 * - Matriz de afinidad real entre Género y Tema.
 * - Pesos por pilar específicos de cada género y valoración de habilidades (Diseño, Tecnología, Programación, Arte, Marketing).
 * - Alcance del proyecto (Indie vs Pequeño) y huecos extensibles de canales de distribución de los 90.
 * - Restricciones reales de hardware (ej. límite estricto de 64 KB en Gobodore 64).
 * - Determinismo de 4 críticas realistas (1.0 a 10.0) con veredictos argumentados.
 * - Simulación diaria de ventas (`simulate_sales_day`) con permanencia proporcional a la nota y ventas reales.
 */

export const TYCOON_LUA_SCRIPT = `
-- =========================================================================
-- HARD TIMES OF A CODER :: MOTOR ECONÓMICO Y DE CRÍTICAS EN LUA (WASM)
-- =========================================================================

local function clamp(val, min_v, max_v)
  if val < min_v then return min_v end
  if val > max_v then return max_v end
  return val
end

local function round_half(val)
  return math.floor(val * 2.0 + 0.5) / 2.0
end

local function round_tenth(val)
  return math.floor(val * 10.0 + 0.5) / 10.0
end

-- Perfiles ideales por género: 0 = Menos, 1 = Medio, 2 = Más
local GENRE_PROFILES = {
  accion = {
    motor        = { ideal = 2, weight = 1.6 },
    jugabilidad  = { ideal = 2, weight = 2.2 },
    narrativa    = { ideal = 0, weight = 0.6 },
    diseno_mundo = { ideal = 1, weight = 1.0 },
    ia           = { ideal = 1, weight = 1.2 },
    sonido       = { ideal = 1, weight = 1.1 },
    graficos     = { ideal = 2, weight = 1.6 },
    interfaz     = { ideal = 1, weight = 0.8 },
    optimizacion = { ideal = 2, weight = 1.7 },
  },
  aventura = {
    motor        = { ideal = 1, weight = 0.9 },
    jugabilidad  = { ideal = 1, weight = 1.2 },
    narrativa    = { ideal = 2, weight = 2.3 },
    diseno_mundo = { ideal = 2, weight = 2.0 },
    ia           = { ideal = 0, weight = 0.6 },
    sonido       = { ideal = 1, weight = 1.2 },
    graficos     = { ideal = 2, weight = 1.6 },
    interfaz     = { ideal = 2, weight = 1.4 },
    optimizacion = { ideal = 0, weight = 0.6 },
  },
  rpg = {
    motor        = { ideal = 1, weight = 1.0 },
    jugabilidad  = { ideal = 2, weight = 1.6 },
    narrativa    = { ideal = 2, weight = 2.2 },
    diseno_mundo = { ideal = 2, weight = 2.1 },
    ia           = { ideal = 1, weight = 1.2 },
    sonido       = { ideal = 1, weight = 1.0 },
    graficos     = { ideal = 1, weight = 1.1 },
    interfaz     = { ideal = 2, weight = 1.5 },
    optimizacion = { ideal = 0, weight = 0.7 },
  },
  estrategia = {
    motor        = { ideal = 1, weight = 1.3 },
    jugabilidad  = { ideal = 2, weight = 1.8 },
    narrativa    = { ideal = 0, weight = 0.5 },
    diseno_mundo = { ideal = 1, weight = 1.1 },
    ia           = { ideal = 2, weight = 2.4 },
    sonido       = { ideal = 0, weight = 0.6 },
    graficos     = { ideal = 1, weight = 0.9 },
    interfaz     = { ideal = 2, weight = 2.0 },
    optimizacion = { ideal = 1, weight = 1.2 },
  },
  simulacion = {
    motor        = { ideal = 2, weight = 2.3 },
    jugabilidad  = { ideal = 1, weight = 1.3 },
    narrativa    = { ideal = 0, weight = 0.4 },
    diseno_mundo = { ideal = 1, weight = 1.0 },
    ia           = { ideal = 2, weight = 2.0 },
    sonido       = { ideal = 0, weight = 0.6 },
    graficos     = { ideal = 0, weight = 0.7 },
    interfaz     = { ideal = 2, weight = 2.0 },
    optimizacion = { ideal = 2, weight = 1.6 },
  },
  plataformas = {
    motor        = { ideal = 1, weight = 1.2 },
    jugabilidad  = { ideal = 2, weight = 2.4 },
    narrativa    = { ideal = 0, weight = 0.5 },
    diseno_mundo = { ideal = 2, weight = 2.0 },
    ia           = { ideal = 0, weight = 0.7 },
    sonido       = { ideal = 1, weight = 1.2 },
    graficos     = { ideal = 2, weight = 1.7 },
    interfaz     = { ideal = 0, weight = 0.6 },
    optimizacion = { ideal = 2, weight = 1.8 },
  },
}

-- Afinidad Género x Tema
local SYNERGY_MATRIX = {
  accion = {
    fantasia = 1.05, scifi = 1.20, cibernetica = 1.20, terror = 1.08,
    motor = 1.00, misterio = 0.72, supervivencia = 1.10, gestion = 0.58,
  },
  aventura = {
    fantasia = 1.15, scifi = 1.10, cibernetica = 1.12, terror = 1.18,
    motor = 0.62, misterio = 1.22, supervivencia = 1.05, gestion = 0.65,
  },
  rpg = {
    fantasia = 1.24, scifi = 1.12, cibernetica = 1.18, terror = 0.96,
    motor = 0.55, misterio = 0.95, supervivencia = 1.08, gestion = 0.68,
  },
  estrategia = {
    fantasia = 1.14, scifi = 1.22, cibernetica = 1.08, terror = 0.78,
    motor = 0.65, misterio = 0.74, supervivencia = 1.05, gestion = 1.18,
  },
  simulacion = {
    fantasia = 0.58, scifi = 1.06, cibernetica = 0.95, terror = 0.60,
    motor = 1.22, misterio = 0.68, supervivencia = 1.12, gestion = 1.24,
  },
  plataformas = {
    fantasia = 1.18, scifi = 1.14, cibernetica = 1.10, terror = 0.92,
    motor = 0.72, misterio = 0.78, supervivencia = 0.88, gestion = 0.56,
  },
}

local PLATFORM_FIT = {
  pc_dos = {
    accion = 0.96, aventura = 1.10, rpg = 1.14, estrategia = 1.20, simulacion = 1.20, plataformas = 0.88,
    base_buyers = 18500, price = 18, baseline_share = 42.0,
  },
  gobodore_64 = {
    accion = 1.18, aventura = 1.04, rpg = 0.95, estrategia = 0.88, simulacion = 0.76, plataformas = 1.20,
    base_buyers = 25000, price = 12, baseline_share = 58.0,
  },
}

local PILLAR_NAMES = {
  motor = "Motor",
  jugabilidad = "Jugabilidad",
  narrativa = "Narrativa",
  diseno_mundo = "Diseño de Mundo",
  ia = "IA",
  sonido = "Sonido",
  graficos = "Gráficos",
  interfaz = "Interfaz",
  optimizacion = "Optimización",
}

function evaluate_game(input)
  local genre = input.genre or "accion"
  local theme = input.theme or "scifi"
  local platform = input.platform or "pc_dos"
  local scope = input.scope or "indie"
  local alloc = input.allocation or {}
  local bugs = tonumber(input.bugs) or 0
  local skills = input.skills or { tech = 1, design = 1, coding = 1, art = 1, marketing = 1 }
  local tech_points = tonumber(input.tech_points) or 20
  local design_points = tonumber(input.design_points) or 20
  local engine_quality = tonumber(input.engine_quality_bonus) or 0.0
  local engine_plat_fit = input.engine_platform_fit ~= false
  local engine_genre_fit = input.engine_genre_fit ~= false
  local has_save = input.has_save == true
  local has_disk_save = input.has_disk_save == true
  local has_adv_audio = input.has_adv_audio == true
  local has_compression = input.has_compression == true
  local tech_count = tonumber(input.tech_count) or 0
  local repeated_combo = input.repeated_combo == true
  local crunch_used = input.crunch_used == true
  local scope_sales_mult = tonumber(input.scope_sales_mult) or 1.0
  local trending_match = input.trending_match == true
  local share_pct_input = tonumber(input.platform_share_pct)

  local profile = GENRE_PROFILES[genre] or GENRE_PROFILES.accion
  local synergy = (SYNERGY_MATRIX[genre] and SYNERGY_MATRIX[genre][theme]) or 0.95
  local plat = PLATFORM_FIT[platform] or PLATFORM_FIT.pc_dos
  local plat_fit = plat[genre] or 1.0

  -- 1. Puntuación por alineación de pilares
  local total_weight = 0.0
  local achieved = 0.0
  local strongest_key = "jugabilidad"
  local strongest_score = -1.0
  local weakest_key = "motor"
  local weakest_gap = -1.0

  for key, spec in pairs(profile) do
    local chosen = tonumber(alloc[key]) or 0
    local diff = math.abs(chosen - spec.ideal)
    local ratio = 1.0
    if diff == 1 then
      ratio = 0.56
    elseif diff >= 2 then
      ratio = 0.14
    end
    if spec.ideal == 0 and chosen > 0 then
      ratio = 0.75
    end

    achieved = achieved + ratio * spec.weight
    total_weight = total_weight + spec.weight

    if chosen == 2 and spec.ideal >= 1 and (spec.weight * ratio) > strongest_score then
      strongest_score = spec.weight * ratio
      strongest_key = key
    end

    local gap = (spec.ideal - chosen) * spec.weight
    if gap > weakest_gap then
      weakest_gap = gap
      weakest_key = key
    end
  end

  local alignment_ratio = achieved / math.max(total_weight, 1.0)
  local base_score = 1.8 + alignment_ratio * 5.4

  -- 2. Habilidades del personaje + puntos generados
  local sk_design = tonumber(skills.design) or 1
  local sk_tech = tonumber(skills.tech) or 1
  local sk_coding = tonumber(skills.coding) or 1
  local sk_art = tonumber(skills.art) or 1
  local sk_marketing = tonumber(skills.marketing) or 1

  local core_skill_avg = (sk_design + sk_tech + sk_coding + sk_art) / 4.0
  local skill_bonus = clamp((core_skill_avg - 1.0) * 0.34, 0.0, 1.55)
  local points_avg = (tech_points + design_points) / 2.0
  local points_bonus = clamp((points_avg - 18.0) * 0.025, -0.35, 0.80)

  -- Alcance pequeño exige más base técnica pero aporta ambición
  local scope_bonus = 0.0
  if scope == "small" then
    scope_bonus = 0.22
  end

  -- 2b. Motor y módulos tecnológicos
  local engine_bonus = engine_quality
  if not engine_plat_fit then
    engine_bonus = engine_bonus - 0.55
  elseif engine_genre_fit then
    engine_bonus = engine_bonus + 0.20
  end

  local feature_bonus = math.min(tech_count * 0.08, 0.42)
  if (genre == "rpg" or genre == "aventura") then
    if has_disk_save then
      feature_bonus = feature_bonus + 0.32
    elseif not has_save then
      feature_bonus = feature_bonus - 0.45
    end
  end
  if has_adv_audio then
    feature_bonus = feature_bonus + 0.22
  end

  -- 3. Afinidad Género x Tema y Plataforma
  local synergy_delta = (synergy - 1.0) * 3.6
  local platform_delta = (plat_fit - 1.0) * 2.6

  -- 4. Restricciones reales de hardware
  local hardware_warning = nil
  local hw_penalty = 0.0
  local graf = tonumber(alloc.graficos) or 0
  local mundo = tonumber(alloc.diseno_mundo) or 0
  local opt = tonumber(alloc.optimizacion) or 0
  local motor = tonumber(alloc.motor) or 0
  local sonido = tonumber(alloc.sonido) or 0
  local ia = tonumber(alloc.ia) or 0
  local interfaz = tonumber(alloc.interfaz) or 0
  local jug = tonumber(alloc.jugabilidad) or 0

  if platform == "gobodore_64" then
    if graf == 2 and mundo == 2 and opt == 0 and not has_compression then
      hw_penalty = 1.95
      hardware_warning = "Desbordamiento de 64 KB en Gobodore 64: demasiados sprites y mapas sin optimización."
    elseif graf == 2 and mundo == 2 and opt == 0 and has_compression then
      hw_penalty = 0.75
      hardware_warning = "Compresión LZ77 salvó parte de los 64 KB en Gobodore 64, aunque persiste cierta lentitud."
    elseif (graf == 2 or mundo == 2) and opt == 0 and motor == 0 and not has_compression then
      hw_penalty = 1.25
      hardware_warning = "Tirones severos en Gobodore 64 por falta de optimización de memoria."
    elseif sonido >= 1 then
      platform_delta = platform_delta + 0.25
    end
  else
    if (genre == "estrategia" or genre == "simulacion" or genre == "rpg") and interfaz == 0 then
      hw_penalty = 1.05
      hardware_warning = "Interfaz MS-DOS arcaica e incómoda para un título con tantos sistemas."
    elseif motor == 0 and opt == 0 then
      hw_penalty = 0.90
      hardware_warning = "Incompatibilidad con tarjetas Sound Blaster y caídas en 386DX."
    end
  end

  -- 5. Penalización por bugs y repetición
  local bug_penalty = math.min(bugs * 0.24, 3.4)
  local repeat_penalty = repeated_combo and 0.90 or 0.0

  local raw_final = base_score + skill_bonus + points_bonus + scope_bonus + engine_bonus + feature_bonus + synergy_delta + platform_delta - hw_penalty - bug_penalty - repeat_penalty
  local final_avg = clamp(round_tenth(raw_final), 1.0, 10.0)

  local synergy_label = "Combinación estándar"
  if synergy >= 1.16 then
    synergy_label = "Sinergia brillante"
  elseif synergy <= 0.72 then
    synergy_label = "Mezcla incoherente"
  end

  local highlights = {}
  if strongest_score > 0 then
    table.insert(highlights, "Destaca su " .. PILLAR_NAMES[strongest_key])
  end
  if not engine_plat_fit then
    table.insert(highlights, "Motor poco adaptado al hardware")
  end
  if has_disk_save and (genre == "rpg" or genre == "aventura") then
    table.insert(highlights, "Guardado en disquete fiable")
  elseif not has_save and (genre == "rpg" or genre == "aventura") then
    table.insert(highlights, "Sin guardado en partida larga")
  end
  if has_adv_audio then
    table.insert(highlights, "Audio SID/FM/PCM destacado")
  end
  if has_compression and platform == "gobodore_64" then
    table.insert(highlights, "Compresión LZ77 en 64 KB")
  end
  if weakest_gap >= 1.5 and (tonumber(alloc[weakest_key]) or 0) == 0 then
    table.insert(highlights, "Carencia en " .. PILLAR_NAMES[weakest_key])
  end
  if bugs >= 5 then
    table.insert(highlights, bugs .. " errores técnicos detectados")
  elseif bugs == 0 then
    table.insert(highlights, "Pulido técnico limpio")
  end
  if hardware_warning ~= nil then
    table.insert(highlights, hardware_warning)
  end
  if repeated_combo then
    table.insert(highlights, "Fórmula repetida")
  end

  local function make_verdict(kind, s)
    if bugs >= 6 then
      if kind == "tecnico" then
        return "Código inestable con " .. bugs .. " fallos graves de ejecución que obligan a reiniciar el equipo."
      end
      return "La propuesta tiene momentos válidos, pero los cuelgues constantes (" .. bugs .. " bugs) arruinan la partida."
    end
    if hardware_warning ~= nil and s < 6.5 then
      return hardware_warning .. " Exige una revisión técnica seria."
    end
    if synergy <= 0.72 then
      return "La temática choca con las mecánicas del género y el resultado carece de coherencia."
    end

    if kind == "arte" then
      if graf == 2 and sonido >= 1 then
        return "Apartado pixel art expresivo y sonido bien aprovechado para el hardware; entra por los ojos."
      elseif graf == 0 then
        return "Presentación visual demasiado austera frente a la competencia actual en estanterías."
      else
        return "Dirección artística correcta y legible, aunque sin alardes técnicos memorables."
      end
    elseif kind == "tecnico" then
      if opt == 2 and motor >= 1 and bugs == 0 then
        return "Ejecución fluida, tiempos de carga ágiles y cero errores críticos. Gran trabajo de ingeniería."
      elseif motor == 0 or opt == 0 then
        return "Se perciben tirones puntuales y falta de depuración en el código base."
      else
        return "Estabilidad técnica sólida; cumple sin sobresaltos en la mayoría de configuraciones."
      end
    elseif kind == "sistemas" then
      if s >= 8.0 then
        return "Sistemas bien engranados y gran respuesta en " .. PILLAR_NAMES[strongest_key] .. ". Muy recomendable."
      elseif s >= 6.0 then
        return "Buen núcleo en " .. PILLAR_NAMES[strongest_key] .. ", aunque la profundidad de " .. PILLAR_NAMES[weakest_key] .. " queda justa."
      else
        return "Bucle de juego irregular; la falta de peso en " .. PILLAR_NAMES[weakest_key] .. " pasa factura."
      end
    else
      if s >= 8.5 then
        return "Un título ambicioso y redondo que demuestra madurez de diseño en el estudio."
      elseif s >= 6.8 then
        return "Lanzamiento sólido con identidad propia, con margen de mejora en " .. PILLAR_NAMES[weakest_key] .. "."
      else
        return "Diseño desequilibrado para el público exigente; le falta cohesión en las decisiones clave."
      end
    end
  end

  local mag1_bias = ((graf + sonido) - 2) * 0.32 + (sk_art - 1) * 0.08 + (platform == "gobodore_64" and 0.25 or -0.15)
  local mag2_bias = ((motor + opt) - 2) * 0.35 + (sk_coding - 1) * 0.08 - (bugs * 0.08) - 0.10
  local mag3_bias = ((ia + interfaz + jug) - 3) * 0.26 + (platform == "pc_dos" and 0.25 or -0.20)
  local mag4_bias = (synergy - 1.0) * 1.5 - (crunch_used and bugs > 2 and 0.45 or 0.15)

  local s1 = clamp(round_half(final_avg + mag1_bias), 1.0, 10.0)
  local s2 = clamp(round_half(final_avg + mag2_bias), 1.0, 10.0)
  local s3 = clamp(round_half(final_avg + mag3_bias), 1.0, 10.0)
  local s4 = clamp(round_half(final_avg + mag4_bias), 1.0, 10.0)

  local true_avg = round_tenth((s1 + s2 + s3 + s4) / 4.0)

  local reviews = {
    {
      magazine = "Pixel 64 Hoy",
      criticName = "Elena Vargas",
      score = s1,
      verdict = make_verdict("arte", s1),
      highlights = highlights,
    },
    {
      magazine = "Bit & Código",
      criticName = "Mateo Solís",
      score = s2,
      verdict = make_verdict("tecnico", s2),
      highlights = highlights,
    },
    {
      magazine = "PC Laboratorio",
      criticName = "Clara Méndez",
      score = s3,
      verdict = make_verdict("sistemas", s3),
      highlights = highlights,
    },
    {
      magazine = "Crónica Hardcore",
      criticName = "Damián K.",
      score = s4,
      verdict = make_verdict("diseno", s4),
      highlights = highlights,
    },
  }

  -- Potencial diario inicial y permanencia en tiendas según nota, alcance y Marketing
  local fans = tonumber(input.fans) or 0
  local score_curve = (math.max(true_avg / 10.0, 0.14)) ^ 2.35
  local fan_multiplier = 1.0 + math.min(fans / 7500.0, 2.8)
  local marketing_mult = 1.0 + (sk_marketing - 1) * 0.08
  local trend_mult = trending_match and 1.22 or 1.0
  local active_share_pct = share_pct_input or plat.baseline_share
  local share_mult = clamp(active_share_pct / plat.baseline_share, 0.45, 1.85)

  local daily_potential = math.floor(plat.base_buyers * 0.0022 * score_curve * fan_multiplier * plat_fit * scope_sales_mult * marketing_mult * trend_mult * share_mult)
  if true_avg < 3.5 then
    daily_potential = math.max(2, math.floor(daily_potential * 0.5))
  else
    daily_potential = math.max(5, daily_potential)
  end

  -- Longevidad en estanterías (en días reales del juego)
  local max_market_days = 24
  if true_avg >= 8.5 then
    max_market_days = 126
  elseif true_avg >= 7.0 then
    max_market_days = 84
  elseif true_avg >= 5.5 then
    max_market_days = 56
  elseif true_avg >= 4.0 then
    max_market_days = 35
  end
  max_market_days = math.floor(max_market_days + (sk_marketing - 1) * 3 + (scope == "small" and 10 or 0))

  local fan_gain = math.floor((true_avg - 5.1) * 125 * marketing_mult)
  if fan_gain < 0 and fans + fan_gain < 0 then
    fan_gain = -fans
  end

  return {
    averageScore = true_avg,
    reviews = reviews,
    hardwareWarning = hardware_warning,
    synergyLabel = synergy_label,
    dailyPotentialUnits = daily_potential,
    maxMarketDays = max_market_days,
    pricePerCopy = plat.price,
    fanGain = fan_gain,
  }
end

-- Simulación diaria de ventas: alimenta la barra diaria de cada juego y determina cuándo sale de tiendas.
function simulate_sales_day(game_score, days_on_market, max_market_days, daily_potential, price_per_copy, revenue_share, trend_mult, market_mult)
  local d = tonumber(days_on_market) or 1
  local max_d = tonumber(max_market_days) or 42
  local score = tonumber(game_score) or 5.0
  local pot = tonumber(daily_potential) or 6
  local price = tonumber(price_per_copy) or 12
  local share = tonumber(revenue_share) or 1.0
  local trend = tonumber(trend_mult) or 1.0
  local mkt = clamp(tonumber(market_mult) or 1.0, 0.45, 1.85)

  if d > max_d or pot <= 0 then
    return { units = 0, revenue = 0, still_active = false }
  end

  -- Curva diaria: pequeño pico en los primeros días de estreno y caída progresiva según puntuación
  local progress_ratio = d / math.max(max_d, 1)
  local curve = 1.0
  if d <= 5 then
    curve = 0.85 + d * 0.06
  else
    local exponent = 1.85
    if score >= 8.5 then
      exponent = 1.15
    elseif score >= 7.0 then
      exponent = 1.45
    elseif score < 4.5 then
      exponent = 2.6
    end
    curve = math.max(0.0, (1.0 - progress_ratio) ^ exponent) * 1.15
  end

  local units = math.floor(pot * curve * trend * mkt + 0.5)
  if units < 1 then
    if d < max_d and score >= 6.0 and progress_ratio < 0.85 then
      units = 1
    else
      return { units = 0, revenue = 0, still_active = false }
    end
  end

  local revenue = math.floor(units * price * share + 0.5)
  return {
    units = units,
    revenue = revenue,
    still_active = d < max_d,
  }
end

-- Mantenido por compatibilidad en pruebas puntuales de curva semanal agregada
function simulate_sales_week(game_score, weeks_on_market, current_weekly_units, price_per_copy)
  local w = tonumber(weeks_on_market) or 1
  local score = tonumber(game_score) or 5.0
  local prev = tonumber(current_weekly_units) or 0
  local price = tonumber(price_per_copy) or 12

  if w >= 16 or prev < 4 then
    return { units = 0, revenue = 0 }
  end

  local decay = 0.58
  if score >= 8.5 then
    decay = 0.82
  elseif score >= 7.0 then
    decay = 0.72
  elseif score < 4.5 then
    decay = 0.36
  end

  local units = math.floor(prev * decay)
  if units < 3 then units = 0 end
  return {
    units = units,
    revenue = units * price,
  }
end
`;
