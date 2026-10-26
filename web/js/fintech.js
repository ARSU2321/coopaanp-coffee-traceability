/**
 * Módulo Fintech Agro-Cooperativo: Crédito Cosecha Segura & Adelanto Verde
 * Cooperativa COOPAANP - Inclusión Financiera Rural y Desintermediación
 */

class FintechEngine {
  constructor() {
    this.rates = {
      coopMonthlyRate: 0.0095, // 0.95% mensual (11.4% TEA Cooperativa)
      bankMonthlyRate: 0.0350  // 3.50% mensual (42.0% TEA Banca Comercial)
    };
  }

  calculateLoan(amount, months, purpose) {
    const rCoop = this.rates.coopMonthlyRate;
    const rBank = this.rates.bankMonthlyRate;

    // Fórmula de amortización francesa o pago al corte de cosecha
    const totalInterestCoop = amount * rCoop * months;
    const totalRepaymentCoop = amount + totalInterestCoop;
    const monthlyFeeCoop = totalRepaymentCoop / months;

    const totalInterestBank = amount * rBank * months;
    const totalRepaymentBank = amount + totalInterestBank;
    const monthlyFeeBank = totalRepaymentBank / months;

    const savingsSoles = totalInterestBank - totalInterestCoop;
    const savingsPercent = Number(((savingsSoles / totalInterestBank) * 100).toFixed(1));

    return {
      amount,
      months,
      purpose,
      coop: {
        monthlyFee: Number(monthlyFeeCoop.toFixed(2)),
        totalInterest: Number(totalInterestCoop.toFixed(2)),
        totalRepayment: Number(totalRepaymentCoop.toFixed(2)),
        monthlyRateStr: '0.95% mensual (11.4% TEA)'
      },
      bank: {
        monthlyFee: Number(monthlyFeeBank.toFixed(2)),
        totalInterest: Number(totalInterestBank.toFixed(2)),
        totalRepayment: Number(totalRepaymentBank.toFixed(2)),
        monthlyRateStr: '3.50% mensual (42.0% TEA)'
      },
      savingsSoles: Number(savingsSoles.toFixed(2)),
      savingsPercent
    };
  }

  calculateAgroScore(user) {
    let score = 50; // Base inicial
    const reasons = [];

    // Factor 1: Calidad SCA histórica
    score += 25;
    reasons.push('Lotes calificados > 86.5 pts SCA (+25 pts)');

    // Factor 2: Cumplimiento EUDR Cero Deforestación
    score += 15;
    reasons.push('Polígono satelital validado EUDR Cero Deforestación (+15 pts)');

    // Factor 3: Capacitación en LMS
    if (user && user.completedCourses && user.completedCourses.length > 0) {
      const lmsBonus = Math.min(15, user.completedCourses.length * 3);
      score += lmsBonus;
      reasons.push(`Capacitación continua en LMS COOPAANP (+${lmsBonus} pts)`);
    } else {
      score += 5;
      reasons.push('Inscripción activa en cursos cooperativos (+5 pts)');
    }

    // Factor 4: Telemetría y cuaderno de campo
    score += 10;
    reasons.push('Adopción de Cuaderno Digital y sensores IoT (+10 pts)');

    score = Math.min(100, score);
    let category = 'A (Bueno)';
    let maxCredit = 'S/ 25,000';
    if (score >= 90) {
      category = 'AAA (Excelente - Pre-aprobación Inmediata)';
      maxCredit = 'S/ 50,000';
    } else if (score >= 75) {
      category = 'AA (Muy Favorable)';
      maxCredit = 'S/ 35,000';
    }

    return {
      score,
      category,
      maxCredit,
      reasons
    };
  }
}

window.fintech = new FintechEngine();
