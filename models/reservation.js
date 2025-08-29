/** Reservation for Lunchly */

const moment = require("moment");
const db = require("../db");

/** A reservation for a party */
class Reservation {
  constructor({ id, customerId, numGuests, startAt, notes }) {
    this.id = id;
    this.customerId = customerId; // immutable after first set
    this.numGuests = numGuests;   // must be positive integer
    this.startAt = startAt;       // must be a valid Date
    this.notes = notes ?? "";
  }

  // ---- getters/setters ----

  set notes(val) {
    this._notes = val ? String(val) : "";
  }
  get notes() {
    return this._notes;
  }

  set customerId(val) {
    if (this._customerId !== undefined && this._customerId !== Number(val)) {
      throw new Error("customerId cannot be changed once set");
    }
    const n = Number(val);
    if (!Number.isInteger(n) || n <= 0) throw new Error("customerId required");
    this._customerId = n;
  }
  get customerId() {
    return this._customerId;
  }

  set numGuests(val) {
    const n = Number(val);
    if (!Number.isInteger(n) || n <= 0) {
      throw new Error("numGuests must be a positive integer");
    }
    this._numGuests = n;
  }
  get numGuests() {
    return this._numGuests;
  }

  set startAt(val) {
    const d = val instanceof Date ? val : new Date(val);
    if (isNaN(d.getTime())) {
      throw new Error("startAt must be a valid Date/time");
    }
    this._startAt = d;
  }
  get startAt() {
    return this._startAt;
  }

  /** formatter for startAt (nice for templates) */
  get formattedStartAt() {
    return moment(this.startAt).format("MMMM Do YYYY, h:mm a");
  }
  // keep original method name working too
  getformattedStartAt() {
    return this.formattedStartAt;
  }

  /** given a customer id, find their reservations. */
  static async getReservationsForCustomer(customerId) {
    const results = await db.query(
      `SELECT id, 
              customer_id AS "customerId", 
              num_guests  AS "numGuests", 
              start_at    AS "startAt", 
              notes       AS "notes"
         FROM reservations 
        WHERE customer_id = $1
        ORDER BY start_at`,
      [customerId]
    );

    return results.rows.map(row => new Reservation(row));
  }

  /** insert or update this reservation */
  async save() {
    if (this.id === undefined) {
      const result = await db.query(
        `INSERT INTO reservations (customer_id, start_at, num_guests, notes)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [this.customerId, this.startAt, this.numGuests, this.notes]
      );
      this.id = result.rows[0].id;
    } else {
      await db.query(
        `UPDATE reservations
            SET customer_id = $1,
                start_at    = $2,
                num_guests  = $3,
                notes       = $4
          WHERE id = $5`,
        [this.customerId, this.startAt, this.numGuests, this.notes, this.id]
      );
    }
  }
}

module.exports = Reservation;
