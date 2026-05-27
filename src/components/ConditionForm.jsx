// src/components/ConditionForm.jsx
import { useState, useEffect } from 'react';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ConditionForm({ condition, onSuccess, onCancel }) {
    const isEditing = !!condition;

    // -- State Mappings --
    const [patientId, setPatientId] = useState('');
    const [conditionName, setConditionName] = useState('');
    const [clinicalStatus, setClinicalStatus] = useState('active');
    const [verificationStatus, setVerificationStatus] = useState('confirmed');
    const [onsetDateTime, setOnsetDateTime] = useState('');
    const [abatementDateTime, setAbatementDateTime] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (condition) {
            setPatientId(condition.subject?.reference?.split('/').pop() || condition.patient?.reference?.split('/').pop() || '');
            setConditionName(condition.code?.text || condition.code?.coding?.[0]?.display || '');
            setClinicalStatus(condition.clinicalStatus?.coding?.[0]?.code || 'active');
            setVerificationStatus(condition.verificationStatus?.coding?.[0]?.code || 'confirmed');
            setOnsetDateTime(condition.onsetDateTime?.split('T')[0] || '');
            setAbatementDateTime(condition.abatementDateTime?.split('T')[0] || '');
        }
    }, [condition]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        if (!conditionName.trim() || !patientId.trim()) {
            return setError("Both Condition Name and Patient Resource ID are required parameters.");
        }

        setLoading(true);

        // Build standard FHIR R4 Condition profile payload
        const resource = {
            resourceType: "Condition",
            clinicalStatus: {
                coding: [{
                    system: "http://terminology.hl7.org/CodeSystem/condition-clinical",
                    code: clinicalStatus
                }]
            },
            verificationStatus: {
                coding: [{
                    system: "http://terminology.hl7.org/CodeSystem/condition-ver-status",
                    code: verificationStatus
                }]
            },
            code: {
                text: conditionName.trim()
            },
            subject: {
                reference: `Patient/${patientId.trim()}`
            }
        };

        if (onsetDateTime) resource.onsetDateTime = onsetDateTime;
        if (abatementDateTime && (clinicalStatus === 'resolved' || clinicalStatus === 'inactive')) {
            resource.abatementDateTime = abatementDateTime;
        }
        if (isEditing) resource.id = condition.id;

        try {
            const endpoint = isEditing ? `/Condition/${condition.id}` : `/Condition`;
            await fetchFHIR(endpoint, {
                method: isEditing ? 'PUT' : 'POST',
                body: JSON.stringify(resource)
            });
            setLoading(false);
            onSuccess();
        } catch (err) {
            setError(err.message);
            setLoading(false);
        }
    };

    return (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm max-w-3xl mx-auto mb-10">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 rounded-t-xl">
                <h2 className="text-lg font-bold text-slate-800">
                    {isEditing ? 'Modify Condition Registry' : 'Record Clinical Condition'}
                </h2>
                <p className="text-sm text-slate-500 mt-1">Configure diagnostic evaluation logs for the clinical chart record timeline.</p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md font-medium">{error}</div>}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                        <label className="text-[12.5px] font-semibold text-slate-700">Patient Resource ID *</label>
                        <Input value={patientId} onChange={e => setPatientId(e.target.value)} disabled={isEditing} placeholder="e.g. 10492" required className="bg-slate-50" />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[12.5px] font-semibold text-slate-700">Condition Name / Diagnosis *</label>
                        <Input value={conditionName} onChange={e => setConditionName(e.target.value)} placeholder="e.g. Type 2 Diabetes Mellitus" required className="bg-slate-50" />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[12.5px] font-semibold text-slate-700">Clinical Status</label>
                        <select value={clinicalStatus} onChange={e => setClinicalStatus(e.target.value)} className="flex h-10 w-full rounded-md border border-[hsl(var(--input))] bg-slate-50 px-3 py-2 text-sm focus:outline-none">
                            <option value="active">Active</option>
                            <option value="recurrence">Recurrence</option>
                            <option value="relapse">Relapse</option>
                            <option value="inactive">Inactive</option>
                            <option value="remission">Remission</option>
                            <option value="resolved">Resolved</option>
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[12.5px] font-semibold text-slate-700">Verification Status</label>
                        <select value={verificationStatus} onChange={e => setVerificationStatus(e.target.value)} className="flex h-10 w-full rounded-md border border-[hsl(var(--input))] bg-slate-50 px-3 py-2 text-sm focus:outline-none">
                            <option value="confirmed">Confirmed</option>
                            <option value="provisional">Provisional</option>
                            <option value="differential">Differential</option>
                            <option value="unconfirmed">Unconfirmed</option>
                            <option value="refuted">Refuted</option>
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[12.5px] font-semibold text-slate-700">Onset Date</label>
                        <Input type="date" value={onsetDateTime} onChange={e => setOnsetDateTime(e.target.value)} className="bg-slate-50" />
                    </div>

                    {(clinicalStatus === 'resolved' || clinicalStatus === 'inactive') && (
                        <div className="space-y-1.5">
                            <label className="text-[12.5px] font-semibold text-slate-700">Abatement / Resolution Date</label>
                            <Input type="date" value={abatementDateTime} onChange={e => setAbatementDateTime(e.target.value)} className="bg-slate-50" />
                        </div>
                    )}
                </div>

                <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 mt-6">
                    <Button type="button" variant="outline" onClick={onCancel} className="w-24">Cancel</Button>
                    <Button type="submit" disabled={loading} className="w-40 bg-blue-600 hover:bg-blue-700 text-white">
                        {loading ? 'Saving...' : isEditing ? 'Save Changes' : 'Record Condition'}
                    </Button>
                </div>
            </form>
        </div>
    );
}