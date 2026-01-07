import React, { useEffect, useState } from 'react';
import insuranceService from '../services/insuranceService';

const InsurancePage: React.FC = () => {
  const [plans, setPlans] = useState<any[]>([]);
  const [policies, setPolicies] = useState<any[]>([]);
  const [claims, setClaims] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [p, pol, cl] = await Promise.all([
          insuranceService.listPlans({ limit: 20 }),
          insuranceService.myPolicies(),
          insuranceService.listClaims(),
        ]);
        setPlans(p.data?.plans || []);
        setPolicies(pol.data?.policies || []);
        setClaims(cl.data?.claims || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const purchase = async (planId: string) => {
    try {
      const res = await insuranceService.purchase({ planId, paymentFrequency: 'annual' });
      alert('Policy created. Complete payment to activate.');
      console.log(res);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-semibold mb-6">Insurance</h1>
        {loading ? (
          <div>Loading...</div>
        ) : (
          <>
            <h2 className="text-xl font-semibold mb-3">Available Plans</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {plans.map((pl) => (
                <div key={pl._id} className="bg-white border rounded-lg p-4">
                  <div className="font-medium text-gray-900">{pl.name}</div>
                  <div className="text-sm text-gray-600">Type: {pl.type}</div>
                  <div className="text-sm text-gray-600">Coverage: ₹{pl.coverageAmount}</div>
                  <div className="text-sm text-gray-600">Annual Premium: ₹{pl.premiumStructure?.annual}</div>
                  <button onClick={() => purchase(pl._id)} className="mt-3 bg-primary-600 text-white rounded px-3 py-2 text-sm">Purchase</button>
                </div>
              ))}
            </div>

            <h2 className="text-xl font-semibold mb-3">My Policies</h2>
            <div className="space-y-3 mb-8">
              {policies.map((po: any) => (
                <div key={po.policyNumber} className="bg-white border rounded-lg p-4 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-gray-900">{po.plan?.name}</div>
                    <div className="text-sm text-gray-600">Policy: {po.policyNumber} • Status: {po.status}</div>
                  </div>
                </div>
              ))}
            </div>

            <h2 className="text-xl font-semibold mb-3">My Claims</h2>
            <div className="space-y-3">
              {claims.map((c: any) => (
                <div key={c.claimNumber} className="bg-white border rounded-lg p-4 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-gray-900">{c.claimType} - ₹{c.claimAmount}</div>
                    <div className="text-sm text-gray-600">Status: {c.status} • Submitted: {new Date(c.submittedDate).toLocaleDateString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default InsurancePage;


