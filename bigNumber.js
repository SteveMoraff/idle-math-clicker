export class BigNumber {
  /**
   * Creates a new BigNumber.
   * @param {string|number|bigint|BigNumber} value - The numeric value.
   * @param {number} decimals - The number of fractional digits (e.g., 1 for tenths).
   * @param {boolean} internal - (Internal use) If true, value is already scaled.
   */
  constructor(value, decimals = 1, internal = false) {
    this.decimals = decimals;
    this.factor = BigInt(10) ** BigInt(decimals);

    if (internal) {
      // Value is already scaled.
      this.value = value;
      return;
    }

    if (typeof value === 'bigint') {
      // Assume it's an integer; scale it.
      this.value = value * this.factor;
    } else if (typeof value === 'number') {
      // Convert using fixed-point string conversion to avoid floating-point issues.
      let s = value.toFixed(decimals);
      let [intPart, fracPart] = s.split('.');
      this.value = BigInt(intPart + (fracPart || '').padEnd(decimals, '0'));
    } else if (typeof value === 'string') {
      if (value.includes('.')) {
        let [intPart, fracPart] = value.split('.');
        // Pad or truncate the fractional part to the desired length.
        if (fracPart.length < decimals) {
          fracPart = fracPart.padEnd(decimals, '0');
        } else if (fracPart.length > decimals) {
          // Here we simply truncate extra digits. You could also choose to round.
          fracPart = fracPart.slice(0, decimals);
        }
        this.value = BigInt(intPart + fracPart);
      } else {
        // No decimal point—treat as integer and scale it.
        this.value = BigInt(value) * this.factor;
      }
    } else if (value instanceof BigNumber) {
      this.value = value.value;
      this.decimals = value.decimals;
      this.factor = value.factor;
    } else {
      throw new Error("Unsupported type for BigNumber");
    }
  }

  // Helper for creating a new instance directly from an internal (scaled) value.
  static fromInternal(scaledValue, decimals = 1) {
    return new BigNumber(scaledValue, decimals, true);
  }

  // Ensure x is a BigNumber with the correct decimals.
  static _toBigNumber(x, decimals) {
    return x instanceof BigNumber ? x : new BigNumber(x, decimals);
  }

  // Addition
  plus(other) {
    other = BigNumber._toBigNumber(other, this.decimals);
    return BigNumber.fromInternal(this.value + other.value, this.decimals);
  }

  // Subtraction
  minus(other) {
    other = BigNumber._toBigNumber(other, this.decimals);
    return BigNumber.fromInternal(this.value - other.value, this.decimals);
  }

  // Multiplication: result = (this.value * other.value) / factor.
  times(other) {
    other = BigNumber._toBigNumber(other, this.decimals);
    let result = (this.value * other.value) / this.factor;
    return BigNumber.fromInternal(result, this.decimals);
  }

  // Division: result = (this.value * factor) / other.value.
  dividedBy(other) {
    other = BigNumber._toBigNumber(other, this.decimals);
    if (other.value === 0n) {
      throw new Error("Division by zero");
    }
    let result = (this.value * this.factor) / other.value;
    return BigNumber.fromInternal(result, this.decimals);
  }

  // Converts the internal scaled integer back to a human-readable string.
  toString() {
    let s = this.value.toString();
    if (this.decimals === 0) return s;

    // Ensure the string has enough digits to account for the decimal places.
    if (s.length <= this.decimals) {
      s = s.padStart(this.decimals + 1, '0');
    }
    let intPart = s.slice(0, s.length - this.decimals);
    let fracPart = s.slice(s.length - this.decimals);
    // Optionally remove trailing zeros from fractional part.
    fracPart = fracPart.replace(/0+$/, '');
    return fracPart ? intPart + '.' + fracPart : intPart;
  }

  // Serialization for saving.
  toJSON() {
    return { value: this.value.toString(), decimals: this.decimals };
  }

  // Deserialization for loading.
  static fromJSON(obj) {
    return BigNumber.fromInternal(BigInt(obj.value), obj.decimals);
  }
}


export function nameOfNumber(digits) {
  // Require at least 7 digits (i.e. numbers ≥ 10^6)
  if (digits < 7) return "Number too small";

  // The exponent of the smallest number with the given digits.
  const exp = digits - 1;
  // Adjust relative to 10^6 (million)
  const diff = exp - 3; // diff >= 3 when digits >= 7
  const remainder = diff % 3;
  let multiplier;
  if (remainder === 0) multiplier = "One";
  else if (remainder === 1) multiplier = "Ten";
  else multiplier = "One Hundred";

  // n is the index used to form the base name.
  const n = Math.floor(diff / 3);

  // For n between 1 and 9, use standard names.
  const standardNames = {
    1: "Million",
    2: "Billion",
    3: "Trillion",
    4: "Quadrillion",
    5: "Quintillion",
    6: "Sextillion",
    7: "Septillion",
    8: "Octillion",
    9: "Nonillion"
  };
  if (n < 10) {
    return multiplier === "One" ? standardNames[n] : multiplier + " " + standardNames[n];
  }

  // Systematic naming for n >= 10.
  // Define prefix arrays:
  const onesPrefixes   = ["", "un", "duo", "tre", "quattuor", "quin", "sex", "septen", "octo", "novem"];
  const tensPrefixes   = ["", "dec", "vigint", "trigint", "quadragint", "quinquagint", "sexagint", "septuagint", "octogint", "nonagint"];
  const hundredsPrefixes = ["", "cent", "ducent", "trecent", "quadringent", "quingent", "sescent", "septingent", "octingent", "nongent"];

  let baseName = "";
  if (n < 100) {
    // For n between 10 and 99, decompose into tens and ones.
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    baseName = (ones > 0 ? onesPrefixes[ones] : "") + tensPrefixes[tens];
  } else {
    // For n between 100 and 999, decompose into hundreds, tens, and ones.
    const hundreds = Math.floor(n / 100);
    const remainder2 = n % 100;
    const tens = Math.floor(remainder2 / 10);
    const ones = remainder2 % 10;
    baseName = "";
    if (hundreds > 0) baseName += hundredsPrefixes[hundreds];
    if (tens > 0) baseName += tensPrefixes[tens];
    if (ones > 0) baseName += onesPrefixes[ones];
  }
  // Capitalize the first letter of the systematic part.
  baseName = baseName.charAt(0).toUpperCase() + baseName.slice(1);

  return multiplier + " " + baseName + "illion";
}
