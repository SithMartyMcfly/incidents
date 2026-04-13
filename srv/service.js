const cds = require('@sap/cds');

class ProcessorService extends cds.ApplicationService {

  async init() {

    this.before("UPDATE", "Incidents", (req) => this.onUpdate(req));
    this.before("CREATE", "Incidents", (req) => this.changeUrgencyDueToSubject(req));

    // Conexión a la API Externa
    try {
      this.S4bupa = await cds.connect.to('API_BUSINESS_PARTNER');
    } catch (err) {
      console.warn('El destino API_BUSINESS_PARTNER no está configurado. Usando mock local.');
    }

    // Interceptar READ de Customers
    this.on('READ', 'Customers', (req) => this.onCustomerRead(req));

    // Cachear cliente al crear/actualizar incidente
    this.on(['CREATE', 'UPDATE'], 'Incidents', (req, next) => this.onCustomerCache(req, next));

    return super.init();
  }

  changeUrgencyDueToSubject(req) {
    if (req.data.title?.toLowerCase().includes("urgent")) {
      req.data.urgency_code = "H";
    }
  }

  async onUpdate(req) {
    const { status_code } = await SELECT.one(req.subject, i => i.status_code).where({ ID: req.data.ID });
    if (status_code === 'C') {
      return req.reject(400, `Can't modify a closed incident`);
    }
  }

  async onCustomerRead(req) {
    console.log('>> Delegando lectura a S/4HANA...', req.query);

    const top = parseInt(req._queryOptions?.$top) || 100;
    const skip = parseInt(req._queryOptions?.$skip) || 0;

    // IMPORTANTE: usar CustomersRemote
    const { CustomersRemote } = this.entities;

    let result = await this.S4bupa.run(
      SELECT.from(CustomersRemote).limit(top, skip)
    );

    result.$count = 1000;
    return result;
  }

  async onCustomerCache(req, next) {

    const { CustomersRemote, Customers } = this.entities;
    const newCustomerId = req.data.customer_ID;

    const result = await next();

    if (newCustomerId) {
      console.log('>> Cacheando cliente desde S/4HANA...');
      const customer = await this.S4bupa.run(
        SELECT.one(CustomersRemote).where({ ID: newCustomerId })
      );

      if (customer) {
        await UPSERT.into(Customers).entries(customer);
      }
    }

    return result;
  }
}

module.exports = { ProcessorService };