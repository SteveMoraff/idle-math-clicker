export class MathProblem {
  text;
  // Other properties (e.g. a, b, operator, bonus, correctAnswer) are set by the generators.

  constructor(existingProblems) {
    this.createUniqueProblemText(existingProblems);
  }

  // Helper methods for GCD and LCM.
  static gcd(a, b) {
    while (b !== 0) {
      let t = b;
      b = a % b;
      a = t;
    }
    return a;
  }

  static lcm(a, b) {
    return (a * b) / MathProblem.gcd(a, b);
  }

  // A helper method for generating numbers that are likely composite.
  chooseLikelyNotPrimeNumber(max) {
    const num = Math.floor(Math.random() * max) + 1;
    if (num % 2 !== 0 && num % 3 !== 0 && num % 5 !== 0 && Math.random() < 0.65) {
      return this.chooseLikelyNotPrimeNumber(max);
    }
    return num;
  }

  // Modular generation: choose a problem type from the registry and delegate the creation.
  generate() {
    // Get enabled generators from our registry.
    const enabledGenerators = Object.values(MathProblem.problemTypeGenerators)
      .filter(gen => gen.enabled());

    // Fall back to plusMinus if none are enabled.
    const chosenGenerator = enabledGenerators.length > 0 ?
      enabledGenerators[Math.floor(Math.random() * enabledGenerators.length)] :
      MathProblem.problemTypeGenerators.plusMinus;

    // Save the chosen generator for later use (e.g. for getting the question text).
    this.generator = chosenGenerator;
    // Let the chosen generator set up this problem instance.
    chosenGenerator.generate(this);

    // Round bonus if defined.
    if (this.bonus !== undefined) {
      this.bonus = Math.round(this.bonus * 10) / 10;
    }
  }

  // Returns the question text using the generator's method.
  getQuestionText() {
    return this.generator.getQuestionText(this);
  }

  // Ensure that each generated problem has a unique correctAnswer compared to existing problems.
  createUniqueProblemText(problems) {
    let fails;
    do {
      this.generate();
      fails = false;
      problems.forEach(problem => {
        if (problem !== this && problem.correctAnswer === this.correctAnswer) {
          fails = true;
        }
      });
    } while (fails);
    this.text = `<strong style="color: lightgreen;">${this.getQuestionText()}</strong> <span style="color: black;"> bonus: +${this.bonus}%</span>`;
    return this.text;
  }
}

// Registry of problem type generators.
MathProblem.problemTypeGenerators = {
  plusMinus: {
    enabled: () => document.getElementById("option0").checked,
    generate(problem) {
      problem.operator = Math.random() < 0.5 ? "addition" : "subtraction";
      problem.a = Math.floor(Math.random() * 11) + 1;
      problem.b = Math.floor(Math.random() * 11) + 1;
      problem.correctAnswer = problem.operator === "addition" ? problem.a + problem.b : problem.a - problem.b;
      problem.firstChar = String(problem.correctAnswer).charAt(0);
      problem.bonus = (problem.a + problem.b) * 0.2;
    },
    getQuestionText(problem) {
      return problem.operator === "addition"
        ? `${problem.a} + ${problem.b} = ?`
        : `${problem.a} - ${problem.b} = ?`;
    }
  },
  timesDivision: {
    enabled: () => document.getElementById("option1").checked,
    generate(problem) {
      if (Math.random() < 0.5) {
        problem.operator = "multiplication";
        problem.a = Math.floor(Math.random() * 12) + 1;
        problem.b = Math.floor(Math.random() * 12) + 1;
        problem.correctAnswer = problem.a * problem.b;
        problem.bonus = (problem.a + problem.b);
      } else {
        problem.operator = "division";
        problem.b = Math.floor(Math.random() * 11) + 2;
        const quotient = Math.floor(Math.random() * 11) + 2;
        problem.a = problem.b * quotient;
        problem.correctAnswer = quotient;
        problem.bonus = (problem.a + problem.b / 3);
      }
      problem.firstChar = String(problem.correctAnswer).charAt(0);
    },
    getQuestionText(problem) {
      if (problem.operator === "multiplication") {
        return `${problem.a} x ${problem.b} = ?`;
      } else {
        return `${problem.a} ÷ ${problem.b} = ?`;
      }
    }
  },
  solveForX: {
    enabled: () => document.getElementById("option2").checked,
    generate(problem) {
      problem.operator = "solveForX";
      problem.b = Math.floor(Math.random() * 11) + 1;
      problem.correctAnswer = Math.floor(Math.random() * 10) + 1;
      problem.a = problem.correctAnswer + problem.b;
      problem.firstChar = String(problem.correctAnswer).charAt(0);
      problem.bonus = (problem.a + problem.b) * 2;
    },
    getQuestionText(problem) {
      return `Solve for x: x + ${problem.b} = ${problem.a}`;
    }
  },
  leastCommonMultiple: {
    enabled: () => document.getElementById("option3").checked,
    generate(problem) {
      problem.operator = "leastCommonMultiple";
      problem.a = problem.chooseLikelyNotPrimeNumber(25);
      problem.b = problem.chooseLikelyNotPrimeNumber(25);
      problem.correctAnswer = MathProblem.lcm(problem.a, problem.b);
      problem.firstChar = String(problem.correctAnswer).charAt(0);
      problem.bonus = (problem.a + problem.b) * 4;
    },
    getQuestionText(problem) {
      return `LCM of ${problem.a} and ${problem.b} = ?`;
    }
  },
  greatestCommonFactor: {
    enabled: () => document.getElementById("option4").checked,
    generate(problem) {
      problem.operator = "greatestCommonFactor";
      problem.a = problem.chooseLikelyNotPrimeNumber(32);
      problem.b = problem.chooseLikelyNotPrimeNumber(32);
      problem.correctAnswer = MathProblem.gcd(problem.a, problem.b);
      problem.firstChar = String(problem.correctAnswer).charAt(0);
      problem.bonus = (problem.a + problem.b) * 4;
    },
    getQuestionText(problem) {
      return `GCF of ${problem.a} and ${problem.b} = ?`;
    }
  },
  bigPlusMinus: {
    enabled: () => document.getElementById("option5").checked,
    generate(problem) {
      problem.operator = "bigPlusMinus";
      problem.operatorSubType = Math.random() < 0.5 ? "addition" : "subtraction";
      problem.a = Math.floor(Math.random() * 91) + 10;
      problem.b = Math.floor(Math.random() * 91) + 10;
      problem.correctAnswer = problem.operatorSubType === "addition" ? problem.a + problem.b : problem.a - problem.b;
      problem.firstChar = String(problem.correctAnswer).charAt(0);
      problem.bonus = (problem.a + problem.b);
    },
    getQuestionText(problem) {
      return problem.operatorSubType === "addition"
        ? `${problem.a} + ${problem.b} = ?`
        : `${problem.a} - ${problem.b} = ?`;
    }
  },
  easyAlgebra: {
    enabled: () => document.getElementById("option6").checked,
    generate(problem) {
      // Use the provided set of variable names.
      const variableNames = ['a', 'b', 'c', 'x', 'y', '□', '△', '⬡', '◇'];
      problem.variableName = variableNames[Math.floor(Math.random() * variableNames.length)];
      
      // n ranges from 2 to 12.
      problem.n = Math.floor(Math.random() * 11) + 2;
      // x (the solution) ranges from 2 to 12.
      problem.correctAnswer = Math.floor(Math.random() * 11) + 2;
      // m ranges from -12 to +12.
      problem.m = Math.floor(Math.random() * 25) - 12;
      // Calculate p such that: n*x + m = p.
      problem.p = problem.n * problem.correctAnswer + problem.m;
      // Compute bonus based on n, |m|, and the solution.
      problem.bonus = (problem.n + Math.abs(problem.m) + problem.correctAnswer) * 7;
    },
    getQuestionText(problem) {
      // Format the equation part properly (handle negative m).
      const mPart = problem.m >= 0 ? `+${problem.m}` : `${problem.m}`;
      return `${problem.n}${problem.variableName}${mPart} = ${problem.p}, ${problem.variableName} = ?`;
    }
  },
  harderAlgebra: {
    enabled: () => document.getElementById("option7").checked,
    generate(problem) {
      const nonZero = (min, max) => {
        let val;
        do {
          val = Math.floor(Math.random() * (max - min + 1)) + min;
        } while (val === 0);
        return val;
      };
  
      // Choose solution first
      const x = nonZero(-10, 10);
      const y = nonZero(-3, 5);
  
      // Choose coefficients (non-zero)
      let m, n, p, q;
      let det;
      do {
        m = nonZero(-9, 9);
        n = nonZero(-4, 9);
        p = nonZero(-4, 9);
        q = nonZero(-9, 9);
        det = m * q - n * p;
      } while (det === 0); // Ensure system solvable
  
      // Compute correct RHS values
      const r1 = m * x + n * y;
      const r2 = p * x + q * y;
  
      // Store everything
      problem.operator = "harderAlgebra";
      problem.coeff1 = { m, n, r1 };
      problem.coeff2 = { p, q, r2 };
      problem.correctAnswer = x;
      problem.bonus = (Math.abs(m) + Math.abs(n) + Math.abs(p) + Math.abs(q)) * 15;
    },
    getQuestionText(problem) {
      const eq1 = `${problem.coeff1.m}x + ${problem.coeff1.n}y = ${problem.coeff1.r1}`;
      const eq2 = `${problem.coeff2.p}x + ${problem.coeff2.q}y = ${problem.coeff2.r2}`;
      return `${eq1}, ${eq2}, x = ?`;
    }
  }
};
