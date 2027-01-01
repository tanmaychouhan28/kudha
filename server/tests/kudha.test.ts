import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/prisma';

describe('Kudha Two-Sided Scrap Marketplace Integration Tests', () => {
  let userToken: string;
  let collectorToken: string;
  let paperCategoryId: string;
  let collectorId: string;

  beforeAll(async () => {
    const userRes = await request(app).post('/api/auth/demo-switch').send({ target: 'USER' });
    userToken = userRes.body.token;

    const colRes = await request(app).post('/api/auth/demo-switch').send({ target: 'COLLECTOR_1' });
    collectorToken = colRes.body.token;
    collectorId = colRes.body.user.collectorId;

    const cat = await prisma.scrapCategory.findFirst({ where: { code: 'PAPER_OCC' } });
    paperCategoryId = cat!.id;
  });

  it('1. Lists nearby collectors and calculates payout from collector rates', async () => {
    const res = await request(app).get(
      `/api/marketplace/collectors?pincode=400076&scrapCategoryId=${paperCategoryId}&weightKg=50`
    );
    expect(res.status).toBe(200);
    expect(res.body.collectors.length).toBeGreaterThan(0);

    const eligible = res.body.collectors.find((c: any) => c.comparison?.isEligible);
    expect(eligible).toBeDefined();
    expect(eligible.comparison.calculatedPayout).toBe(
      Math.round(50 * eligible.comparison.quotedRatePerKg * 100) / 100
    );
  });

  it('2. Connects user to selected collector and charges connection + commission fee to collector', async () => {
    const res = await request(app)
      .post('/api/marketplace/deals')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        collectorId,
        scrapCategoryId: paperCategoryId,
        estimatedWeightKg: 40,
        pickupAddress: 'Powai Lake View, Mumbai',
        userPincode: '400076',
        userNotes: 'Test deal',
      });

    expect(res.status).toBe(201);
    expect(res.body.deal.dealNumber).toMatch(/^DEAL-\d{4}-\d{4}$/);
    expect(res.body.deal.totalCollectorFee).toBeGreaterThan(0);
    expect(res.body.deal.allowedProcessingMinutes).toBeGreaterThanOrEqual(45);
  });

  it('3. Collector can update rates and weight ranges at any time', async () => {
    const res = await request(app)
      .put('/api/collector/rates')
      .set('Authorization', `Bearer ${collectorToken}`)
      .send({
        rates: [
          {
            scrapCategoryId: paperCategoryId,
            isAccepted: true,
            ratePerKg: 17.0,
            minWeightKg: 5,
            maxWeightKg: 10000,
          },
        ],
      });

    expect(res.status).toBe(200);
  });

  it('4. Rejects collector registration without confirming ₹499 account making charge', async () => {
    const res = await request(app).post('/api/auth/collector/register').send({
      ownerName: 'Test Dealer',
      shopName: 'Test Scrap Mart',
      aadhaarNumber: '998877665544',
      phone: '9898989898',
      email: 'testdealer@gmail.com',
      password: 'password123',
      shopAddress: 'Shop 9, Marol, Mumbai',
      area: 'Marol',
      pincode: '400059',
      accountMakingFeeAccepted: false,
      rates: [{ scrapCategoryId: paperCategoryId, ratePerKg: 15, minWeightKg: 5, maxWeightKg: 1000 }],
    });

    expect(res.status).toBe(400);
  });
});
