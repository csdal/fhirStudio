import { useState, useEffect } from 'react';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function PatientForm({ patient, onSuccess, onCancel }) {
  const isEditing = !!patient;
  
  // -- State: Demographics --
  const [active, setActive] = useState(true);
  const [givenName, setGivenName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [gender, setGender] = useState('unknown');
  const [birthDate, setBirthDate] = useState('');

  // -- State: Contact --
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // -- State: Address --
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Pre-fill form if editing
  useEffect(() => {
    if (patient) {
      setActive(patient.active !== false); // Defaults to true if undefined
      setGivenName(patient.name?.[0]?.given?.join(' ') || '');
      setFamilyName(patient.name?.[0]?.family || '');
      setGender(patient.gender || 'unknown');
      setBirthDate(patient.birthDate || '');

      // Extract Telecoms
      setPhone(patient.telecom?.find(t => t.system === 'phone')?.value || '');
      setEmail(patient.telecom?.find(t => t.system === 'email')?.value || '');

      // Extract Address
      const addr = patient.address?.[0] || {};
      setAddressLine(addr.line?.[0] || '');
      setCity(addr.city || '');
      setState(addr.state || '');
      setPostalCode(addr.postalCode || '');
      setCountry(addr.country || '');
    }
  }, [patient]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!givenName.trim() || !familyName.trim()) {
      return setError("Both given and family names are required.");
    }

    setLoading(true);

    // 1. Base Resource & Demographics
    const resource = {
      resourceType: "Patient",
      active: active,
      name: [{
        use: "official",
        family: familyName.trim(),
        given: givenName.trim().split(' ') // Handle multiple given names separated by space
      }],
      gender: gender,
    };

    if (birthDate) resource.birthDate = birthDate;
    if (isEditing) resource.id = patient.id;

    // 2. Build Telecom Array
    const telecom = [];
    if (phone.trim()) telecom.push({ system: 'phone', value: phone.trim() });
    if (email.trim()) telecom.push({ system: 'email', value: email.trim() });
    if (telecom.length > 0) resource.telecom = telecom;

    // 3. Build Address Array
    const addressObj = {};
    if (addressLine.trim()) addressObj.line = [addressLine.trim()];
    if (city.trim()) addressObj.city = city.trim();
    if (state.trim()) addressObj.state = state.trim();
    if (postalCode.trim()) addressObj.postalCode = postalCode.trim();
    if (country.trim()) addressObj.country = country.trim();
    
    if (Object.keys(addressObj).length > 0) {
      resource.address = [addressObj];
    }

    try {
      const endpoint = isEditing ? `/Patient/${patient.id}` : `/Patient`;
      const method = isEditing ? 'PUT' : 'POST';

      await fetchFHIR(endpoint, {
        method,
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
            {isEditing ? 'Edit Patient Record' : 'Create New Patient'}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {isEditing ? `Modifying resource ID: ${patient.id}` : 'Fill out the demographic information below.'}
          </p>
        </div>
        
        {/* Active Toggle */}
        <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 border border-slate-200 rounded-md shadow-sm hover:bg-slate-50">
          <input 
            type="checkbox" 
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
          />
          <span className="text-[13px] font-semibold text-slate-700">Record Active</span>
        </label>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-8">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md font-medium">
            {error}
          </div>
        )}

        {/* --- Demographics Section --- */}
        <div>
          <h3 className="text-[11.5px] font-bold text-slate-400 tracking-wider uppercase mb-4 border-b border-slate-100 pb-2">Core Demographics</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-[12.5px] font-semibold text-slate-700">Given name(s) *</label>
              <Input value={givenName} onChange={e => setGivenName(e.target.value)} placeholder="e.g. John" required className="bg-slate-50" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12.5px] font-semibold text-slate-700">Family name *</label>
              <Input value={familyName} onChange={e => setFamilyName(e.target.value)} placeholder="e.g. Doe" required className="bg-slate-50" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12.5px] font-semibold text-slate-700">Gender</label>
              <select 
                value={gender}
                onChange={e => setGender(e.target.value)}
                className="flex h-10 w-full rounded-md border border-[hsl(var(--input))] bg-slate-50 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
              >
                <option value="unknown">Unknown</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[12.5px] font-semibold text-slate-700">Birth Date</label>
              <Input type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)} className="bg-slate-50" />
            </div>
          </div>
        </div>

        {/* --- Contact Section --- */}
        <div>
          <h3 className="text-[11.5px] font-bold text-slate-400 tracking-wider uppercase mb-4 border-b border-slate-100 pb-2">Contact Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-[12.5px] font-semibold text-slate-700">Phone</label>
              <Input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 (555) 000-0000" className="bg-slate-50" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12.5px] font-semibold text-slate-700">Email</label>
              <Input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="patient@example.com" className="bg-slate-50" />
            </div>
          </div>
        </div>

        {/* --- Address Section --- */}
        <div>
          <h3 className="text-[11.5px] font-bold text-slate-400 tracking-wider uppercase mb-4 border-b border-slate-100 pb-2">Primary Address</h3>
          <div className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-[12.5px] font-semibold text-slate-700">Address Line</label>
              <Input value={addressLine} onChange={e => setAddressLine(e.target.value)} placeholder="123 Main St, Apt 4B" className="bg-slate-50" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-[12.5px] font-semibold text-slate-700">City</label>
                <Input value={city} onChange={e => setCity(e.target.value)} placeholder="Metropolis" className="bg-slate-50" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12.5px] font-semibold text-slate-700">State / Province</label>
                <Input value={state} onChange={e => setState(e.target.value)} placeholder="NY" className="bg-slate-50" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12.5px] font-semibold text-slate-700">Postal Code</label>
                <Input value={postalCode} onChange={e => setPostalCode(e.target.value)} placeholder="10001" className="bg-slate-50" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12.5px] font-semibold text-slate-700">Country</label>
                <Input value={country} onChange={e => setCountry(e.target.value)} placeholder="USA" className="bg-slate-50" />
              </div>
            </div>
          </div>
        </div>

        {/* --- Footer Actions --- */}
        <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 mt-8">
          <Button type="button" variant="outline" onClick={onCancel} disabled={loading} className="w-24">
            Cancel
          </Button>
          <Button type="submit" disabled={loading} className="w-32 bg-blue-600 hover:bg-blue-700 text-white">
            {loading ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Patient'}
          </Button>
        </div>
      </form>
    </div>
  );
}