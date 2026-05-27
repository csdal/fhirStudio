import { useEffect, useState } from 'react';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function PatientDetailsPane({ id, onEdit }) {
  const [patient, setPatient] = useState(null);
  const [conditions, setConditions] = useState([]);
  const [medications, setMedications] = useState([]);
  const [vitals, setVitals] = useState({});
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('chart');

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const patientData = await fetchFHIR(`/Patient/${id}`);
        setPatient(patientData);

        const loincCodes = "8867-4,8310-5,9279-1,59408-5,8302-2,29463-7,39156-5,55284-4";
        const obsData = await fetchFHIR(`/Observation?subject=Patient/${id}&code=${loincCodes}&_sort=-date`);
        const condData = await fetchFHIR(`/Condition?patient=${id}`);
        const medData = await fetchFHIR(`/MedicationRequest?patient=${id}`);

        setConditions(condData.entry?.map(e => e.resource) || []);
        setMedications(medData.entry?.map(e => e.resource) || []);
        
        parseObservations(obsData.entry?.map(e => e.resource) || []);
      } catch (error) {
        console.error("Error fetching patient details:", error);
      } finally {
        setLoading(false);
      }
    };
    if (id) loadData();
  }, [id]);

  const parseObservations = (observations) => {
    const grouped = {
      '8867-4': { title: 'Heart Rate (bpm)', data: [] },
      '8310-5': { title: 'Temperature (°C)', data: [] },
      '9279-1': { title: 'Respiratory Rate (breaths/min)', data: [] },
      '59408-5': { title: 'Oxygen Saturation (%)', data: [] },
      '8302-2': { title: 'Height (cm)', data: [] },
      '29463-7': { title: 'Weight (kg)', data: [] },
      '39156-5': { title: 'BMI', data: [] },
      'bp': { title: 'Blood Pressure (mmHg)', data: [] }
    };

    observations.forEach(obs => {
      const code = obs.code?.coding?.[0]?.code;
      const dateStr = obs.effectiveDateTime;
      if (!dateStr) return;
      
      const date = new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      const exactTime = new Date(dateStr).getTime();

      if (code === '55284-4') {
        const sys = obs.component?.find(c => c.code?.coding?.[0]?.code === '8480-6')?.valueQuantity?.value;
        const dia = obs.component?.find(c => c.code?.coding?.[0]?.code === '8462-4')?.valueQuantity?.value;
        if (sys && dia) {
          grouped.bp.data.push({ date, time: exactTime, systolic: sys, diastolic: dia });
        }
      } else if (grouped[code] && obs.valueQuantity) {
        grouped[code].data.push({ date, time: exactTime, value: obs.valueQuantity.value });
      }
    });

    Object.keys(grouped).forEach(key => grouped[key].data.sort((a, b) => a.time - b.time));
    setVitals(grouped);
  };

  // Helper variables for clean extraction of FHIR arrays
  const phone = patient?.telecom?.find(t => t.system === 'phone')?.value;
  const email = patient?.telecom?.find(t => t.system === 'email')?.value;
  const address = patient?.address?.[0];

  // Check if any vitals exist to handle the empty state
  const hasVitals = Object.values(vitals).some(config => config.data.length > 0);

  if (loading) return <div className="flex-1 flex justify-center items-center text-slate-400 animate-pulse">Loading Comprehensive Record...</div>;
  if (!patient) return <div className="flex-1 flex justify-center items-center text-red-500">Patient not found.</div>;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Top Header */}
      <div className="h-14 bg-white border-b border-slate-200 flex items-center px-6 justify-between shrink-0">
        <div className="text-[14px] font-semibold flex items-center gap-3 text-slate-800">
          Patient Record
          <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-mono">{patient.id}</span>
          {patient.active === false && <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] uppercase tracking-wider font-bold">Inactive</span>}
        </div>
        <Button onClick={() => onEdit(patient)} variant="outline" className="h-8 text-[12px] text-blue-600 border-blue-200 hover:bg-blue-50">
          ✏️ Edit Patient
        </Button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        
        {/* Core Identity & Contact Card */}
        <Card className="bg-white shadow-sm border-slate-200">
          <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
            <CardTitle className="text-xl text-slate-800 flex items-center gap-3">
              <span className="w-10 h-10 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold text-lg border border-blue-200 shadow-sm">
                {patient.name?.[0]?.given?.[0]?.[0] || 'U'}
              </span>
              <div>
                <div>{patient.name?.[0]?.given?.join(' ')} {patient.name?.[0]?.family}</div>
                <div className="text-[12px] text-slate-500 font-normal mt-0.5 capitalize">
                  {patient.gender || 'Unknown Gender'} • Born {patient.birthDate || 'Unknown'}
                </div>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5 flex flex-wrap gap-x-12 gap-y-6 text-sm">
            <div>
              <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1.5 flex items-center gap-1">📞 Phone</div>
              <div className="font-medium text-slate-800">{phone || '—'}</div>
            </div>
            <div>
              <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1.5 flex items-center gap-1">✉️ Email</div>
              <div className="font-medium text-slate-800">{email || '—'}</div>
            </div>
            <div>
              <div className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mb-1.5 flex items-center gap-1">📍 Primary Address</div>
              <div className="font-medium text-slate-800 leading-snug">
                {address ? (
                  <>
                    <div>{address.line?.[0]}</div>
                    <div>{[address.city, address.state, address.postalCode].filter(Boolean).join(', ')}</div>
                    <div>{address.country}</div>
                  </>
                ) : '—'}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Conditions & Medications Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <Card className="bg-white shadow-sm border-slate-200 overflow-hidden">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3">
              <CardTitle className="text-sm font-semibold text-slate-700">Active Conditions</CardTitle>
            </CardHeader>
            <CardContent className="p-0 max-h-64 overflow-y-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 text-slate-500 font-medium">Condition</th>
                    <th className="px-4 py-2 text-slate-500 font-medium">Onset</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {conditions.length === 0 ? <tr><td colSpan="2" className="p-4 text-center text-slate-400">No conditions recorded</td></tr> : 
                    conditions.map(c => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-800">{c.code?.text || c.code?.coding?.[0]?.display || 'Unknown'}</td>
                        <td className="px-4 py-3 text-slate-600">{c.onsetDateTime?.split('T')[0] || 'Unknown'}</td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-sm border-slate-200 overflow-hidden">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3">
              <CardTitle className="text-sm font-semibold text-slate-700">Current Medications</CardTitle>
            </CardHeader>
            <CardContent className="p-0 max-h-64 overflow-y-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-4 py-2 text-slate-500 font-medium">Medication</th>
                    <th className="px-4 py-2 text-slate-500 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {medications.length === 0 ? <tr><td colSpan="2" className="p-4 text-center text-slate-400">No active medications</td></tr> :
                    medications.map(m => (
                      <tr key={m.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {m.medicationCodeableConcept?.text || m.medicationCodeableConcept?.coding?.[0]?.display || 'Unknown'}
                        </td>
                        <td className="px-4 py-3 text-slate-600 capitalize">
                          <span className={`px-2 py-1 rounded text-xs ${m.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'}`}>
                            {m.status || 'unknown'}
                          </span>
                        </td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>

        {/* Vitals Charts */}
        <Card className="bg-white shadow-sm border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between py-4 border-b border-slate-100">
            <CardTitle className="text-lg font-semibold text-slate-800">Vital Signs Tracking</CardTitle>
            {hasVitals && (
              <div className="flex bg-slate-100 p-1 rounded-lg">
                <button onClick={() => setViewMode('chart')} className={`px-3 py-1 text-sm rounded-md transition-colors ${viewMode === 'chart' ? 'bg-white shadow text-blue-600' : 'text-slate-500'}`}>Charts</button>
                <button onClick={() => setViewMode('table')} className={`px-3 py-1 text-sm rounded-md transition-colors ${viewMode === 'table' ? 'bg-white shadow text-blue-600' : 'text-slate-500'}`}>Table</button>
              </div>
            )}
          </CardHeader>
          <CardContent className="p-0">
            {!hasVitals ? (
              <div className="py-12 text-center text-slate-400 text-sm">
                No vital signs recorded
              </div>
            ) : (
              <div className="p-6 grid grid-cols-1 2xl:grid-cols-2 gap-8">
                {Object.entries(vitals).map(([key, chartConfig]) => {
                  if (chartConfig.data.length === 0) return null;
                  return (
                    <div key={key} className="border border-slate-100 rounded-lg p-4 bg-slate-50/30">
                      <h4 className="text-sm font-semibold text-slate-700 mb-4">{chartConfig.title}</h4>
                      {viewMode === 'chart' ? (
                        <div className="h-64 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartConfig.data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                              <XAxis dataKey="date" tick={{fontSize: 11}} tickMargin={10} stroke="#94a3b8" />
                              <YAxis tick={{fontSize: 11}} stroke="#94a3b8" />
                              <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                              <Legend wrapperStyle={{ fontSize: '12px' }} />
                              {key === 'bp' ? (
                                <>
                                  <Line type="monotone" name="Systolic" dataKey="systolic" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                                  <Line type="monotone" name="Diastolic" dataKey="diastolic" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                                </>
                              ) : (
                                <Line type="monotone" name="Value" dataKey="value" stroke="#0ea5e9" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                              )}
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      ) : (
                        <div className="max-h-64 overflow-y-auto border border-slate-200 rounded">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-slate-100 sticky top-0">
                              <tr><th className="px-3 py-2 font-medium">Date</th><th className="px-3 py-2 font-medium">Reading</th></tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 bg-white">
                              {[...chartConfig.data].reverse().map((row, i) => (
                                <tr key={i} className="hover:bg-slate-50">
                                  <td className="px-3 py-2">{row.date}</td>
                                  <td className="px-3 py-2 font-medium">{key === 'bp' ? `${row.systolic} / ${row.diastolic}` : row.value}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}