/** Customer for Lunchly */

const db = require("../db");
const Reservation = require("./reservation");

/** Customer of the restaurant. */
class Customer {
  constructor({ id, firstName, lastName, phone, notes, reservationCount }) {
    this.id = id;
    this.firstName = firstName;
    this.lastName = lastName;
    this.phone = phone;
    this.notes = notes; // setter normalizes to empty string if falsey
    this.reservationCount = reservationCount ?? 0;
  }

  /** normalize notes to empty string */
  set notes(val) {
    this._notes = val ? String(val) : "";
  }
  get notes() {
    return this._notes;
  }

  /** convenient full name for templates (Part Five) */
  get fullName() {
    return `${this.firstName} ${this.lastName}`;
  }

  /** find all customers. */
  static async all() {
    const results = await db.query(
      `SELECT id, 
              first_name AS "firstName",  
              last_name  AS "lastName", 
              phone, 
              notes
         FROM customers
        ORDER BY last_name, first_name`
    );
    return results.rows.map(c => new Customer(c));
  }

  /** get a customer by ID. */
  static async get(id) {
    const results = await db.query(
      `SELECT id, 
              first_name AS "firstName",  
              last_name  AS "lastName", 
              phone, 
              notes 
         FROM customers 
        WHERE id = $1`,
      [id]
    );

    const customer = results.rows[0];

    if (customer === undefined) {
      const err = new Error(`No such customer: ${id}`);
      err.status = 404;
      throw err;
    }

    return new Customer(customer);
  }

  /** search by name (first OR last, case-insensitive) */
  static async searchByName(term) {
    const q = `%${term}%`;
    const results = await db.query(
      `SELECT id,
              first_name AS "firstName",
              last_name  AS "lastName",
              phone,
              notes
         FROM customers
        WHERE first_name ILIKE $1 OR last_name ILIKE $1
        ORDER BY last_name, first_name`,
      [q]
    );
    return results.rows.map(c => new Customer(c));
  }

  /** top N customers by reservation count (default 10) */
  static async bestCustomers(limit = 10) {
    const results = await db.query(
      `SELECT c.id,
              c.first_name AS "firstName",
              c.last_name  AS "lastName",
              c.phone,
              c.notes,
              COUNT(r.id)  AS "reservationCount"
         FROM customers c
         LEFT JOIN reservations r
           ON r.customer_id = c.id
        GROUP BY c.id
        ORDER BY "reservationCount" DESC, c.last_name, c.first_name
        LIMIT $1`,
      [limit]
    );
    return results.rows.map(c => new Customer(c));
  }

  /** get all reservations for this customer. */
  async getReservations() {
    return await Reservation.getReservationsForCustomer(this.id);
  }

  /** save this customer. */
  async save() {
    if (this.id === undefined) {
      const result = await db.query(
        `INSERT INTO customers (first_name, last_name, phone, notes)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [this.firstName, this.lastName, this.phone, this.notes]
      );
      this.id = result.rows[0].id;
    } else {
      await db.query(
        `UPDATE customers 
            SET first_name=$1, last_name=$2, phone=$3, notes=$4
          WHERE id=$5`,
        [this.firstName, this.lastName, this.phone, this.notes, this.id]
      );
    }
  }
}

module.exports = Customer;
