// src/components/OrganizationForm.jsx
import { useState, useEffect } from 'react';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function OrganizationForm({ organization, parentOrg, onSuccess, onCancel }) {
  const isEditing = !!organization;
  
  // -- State Properties --
  const [active, setActive] = useState(true);
  const [name, setName] = useState('');
  const [partOfId, setPartOfId] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (organization) {
      setActive(organization.active !== false);
      setName(organization.name || '');
      setPartOfId(organization.partOf?.reference?.split('/').pop() || '');
      setPhone(organization.telecom?.find(t => t.system === 'phone')?.value || '');
      setEmail(organization.telecom?.find(t => t.system === 'email')?.value || '');

      const addr = organization.address?.[0] || {};
      setAddressLine(addr.line?.[0] || '');
      setCity(addr.city || '');
      setState(addr.state || '');
      setPostalCode(addr.postalCode || '');
      setCountry(addr.country || '');
    } else if (parentOrg) {
      // Direct injection for "Add Child" workflows
      setPartOfId(parentOrg.id || '');
    }
  }, [organization, parentOrg]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) return setError("Organization Name field is required.");

    setLoading(true);

    const resource = {
      resourceType: "Organization",
      active: active,
      name: name.trim()
    };

    if (isEditing) resource.id = organization.id;

    // Build the structural FHIR Hierarchy node
    if (partOfId.trim()) {
      resource.partOf = {
        reference: `Organization/${partOfId.trim()}`
      };
    }

    const telecom = [];
    if (phone.trim()) telecom.push({ system: 'phone', value: phone.trim() });
    if (email.trim()) telecom.push({ system: 'email', value: email.trim() });
    if (telecom.length > 0) resource.telecom = telecom;

    const addressObj = {};
    if (addressLine.trim()) addressObj.line = [addressLine.trim()];
    if (city.trim()) addressObj.city = city.trim();
    if (state.trim()) addressObj.state = state.trim();
    if (postalCode.trim()) addressObj.postalCode = postalCode.trim();
    if (country.trim()) addressObj.country = country.trim();
    if (Object.keys(addressObj).length > 0) resource.address = [addressObj];

    try {
      const endpoint = isEditing ? `/Organization/${organization.id}` : `/Organization`;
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
      <div className="p-6 border-b border-slate-100 flex justify-between items-start bg-slate-50/50 rounded-t-xl">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            {isEditing ? 'Edit Organization' : parentOrg ? `Add Child Organization under ${parentOrg.name}` : 'Create New Organization'}
          </h2>
          <p className="text-sm text-slate-500 mt-1">Configure workspace infrastructure tracking values.</p>
        </div>
        <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 border border-slate-200 rounded-md shadow-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="w-4 h-4 text-blue-600 rounded border-slate-300" />
          <span className="text-[13px] font-semibold text-slate-700">Record Active</span>
        </label>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-7">
        {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md">{error}</div>}

        <div>
          <h3 className="text-[11.5px] font-bold text-slate-400 tracking-wider uppercase mb-4 border-b border-slate-100 pb-2">Facility Profile</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5 col-span-1 md:col-span-2">
              <label className="text-[12.5px] font-semibold text-slate-700">Organization Name *</label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Hope Medical Center" required className="bg-slate-50" />
            </div>
            <div className="space-y-1.5 col-span-1 md:col-span-2">
              <label className="text-[12.5px] font-semibold text-slate-700">Parent Organization Resource ID (Hierarchy Track)</label>
              <Input value={partOfId} onChange={e => setPartOfId(e.target.value)} placeholder="e.g. 719203 (Leave blank if root facility)" className="bg-slate-50" />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-[11.5px] font-bold text-slate-400 tracking-wider uppercase mb-4 border-b border-slate-100 pb-2">Communications</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Main Office Phone</label><Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 (555) 012-3456" className="bg-slate-50" /></div>
            <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Administrative Email</label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="contact@facility.org" className="bg-slate-50" /></div>
          </div>
        </div>

        <div>
          <h3 className="text-[11.5px] font-bold text-slate-400 tracking-wider uppercase mb-4 border-b border-slate-100 pb-2">Physical Location Address</h3>
          <div className="space-y-5">
            <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Street Route Address</label><Input value={addressLine} onChange={e => setAddressLine(e.target.value)} placeholder="742 Evergreen Terrace" className="bg-slate-50" /></div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">City</label><Input value={city} onChange={e => setCity(e.target.value)} placeholder="Springfield" className="bg-slate-50" /></div>
              <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">State / Region</label><Input value={state} onChange={e => setState(e.target.value)} placeholder="IL" className="bg-slate-50" /></div>
              <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Postal Code</label><Input value={postalCode} onChange={e => setPostalCode(e.target.value)} placeholder="62704" className="bg-slate-50" /></div>
              <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Country</label><Input value={country} onChange={e => setCountry(e.target.value)} placeholder="USA" className="bg-slate-50" /></div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 mt-8">
          <Button type="button" variant="outline" onClick={onCancel} className="w-24">Cancel</Button>
          <Button type="submit" className="w-44 bg-blue-600 text-white hover:bg-blue-700">{loading ? 'Saving...' : isEditing ? 'Save Details' : 'Add Organization'}</Button>
        </div>
      </form>
    </div>
  );
}