import { useState, useEffect } from 'react';
import { fetchFHIR } from '../api/fhirClient';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function PractitionerForm({ practitioner, onSuccess, onCancel }) {
    const isEditing = !!practitioner;

    // -- State: Core & Professional Fields --
    const [active, setActive] = useState(true);
    const [givenName, setGivenName] = useState('');
    const [familyName, setFamilyName] = useState('');
    const [gender, setGender] = useState('unknown');
    const [birthDate, setBirthDate] = useState('');
    const [identifierValue, setIdentifierValue] = useState('');
    const [qualificationText, setQualificationText] = useState('');
    const [role, setRole] = useState('');
    const [specialty, setSpecialty] = useState('');

    // -- State: Contact & Address --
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
        if (practitioner) {
            setActive(practitioner.active !== false);
            setGivenName(practitioner.name?.[0]?.given?.join(' ') || '');
            setFamilyName(practitioner.name?.[0]?.family || '');
            setGender(practitioner.gender || 'unknown');
            setBirthDate(practitioner.birthDate || '');
            setIdentifierValue(practitioner.identifier?.[0]?.value || '');
            setQualificationText(practitioner.qualification?.[0]?.code?.text || '');

            // Parse custom/standard FHIR extensions for role and specialty
            setRole(practitioner.extension?.find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/practitioner-role')?.valueString || '');
            setSpecialty(practitioner.extension?.find(e => e.url === 'http://hl7.org/fhir/StructureDefinition/practitioner-specialty')?.valueString || '');

            setPhone(practitioner.telecom?.find(t => t.system === 'phone')?.value || '');
            setEmail(practitioner.telecom?.find(t => t.system === 'email')?.value || '');
            const addr = practitioner.address?.[0] || {};
            setAddressLine(addr.line?.[0] || '');
            setCity(addr.city || '');
            setState(addr.state || '');
            setPostalCode(addr.postalCode || '');
            setCountry(addr.country || '');
        }
    }, [practitioner]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        if (!givenName.trim() || !familyName.trim()) return setError("Names are required.");

        setLoading(true);

        const resource = {
            resourceType: "Practitioner",
            active: active,
            name: [{ use: "official", family: familyName.trim(), given: givenName.trim().split(' ') }],
            gender,
        };

        if (birthDate) resource.birthDate = birthDate;
        if (isEditing) resource.id = practitioner.id;

        // Map License Identifier
        if (identifierValue.trim()) {
            resource.identifier = [{ use: "official", value: identifierValue.trim() }];
        }

        // Map Qualifications
        if (qualificationText.trim()) {
            resource.qualification = [{ code: { text: qualificationText.trim() } }];
        }

        // Strict FHIR extension mapping for missing parameters
        const extensions = [];
        if (role.trim()) extensions.push({ url: 'http://hl7.org/fhir/StructureDefinition/practitioner-role', valueString: role.trim() });
        if (specialty.trim()) extensions.push({ url: 'http://hl7.org/fhir/StructureDefinition/practitioner-specialty', valueString: specialty.trim() });
        if (extensions.length > 0) resource.extension = extensions;

        // Contact & Address Arrays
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
            const endpoint = isEditing ? `/Practitioner/${practitioner.id}` : `/Practitioner`;
            await fetchFHIR(endpoint, { method: isEditing ? 'PUT' : 'POST', body: JSON.stringify(resource) });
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
                    <h2 className="text-lg font-bold text-slate-800">{isEditing ? 'Edit Practitioner Record' : 'Create New Practitioner'}</h2>
                </div>
                <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 border border-slate-200 rounded-md shadow-sm">
                    <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="w-4 h-4 text-blue-600 rounded border-slate-300" />
                    <span className="text-[13px] font-semibold text-slate-700">Record Active</span>
                </label>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-8">
                {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md">{error}</div>}

                {/* Demographics */}
                <div>
                    <h3 className="text-[11.5px] font-bold text-slate-400 tracking-wider uppercase mb-4 border-b border-slate-100 pb-2">Core Demographics</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Given name(s) *</label><Input value={givenName} onChange={e => setGivenName(e.target.value)} required className="bg-slate-50" /></div>
                        <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Family name *</label><Input value={familyName} onChange={e => setFamilyName(e.target.value)} required className="bg-slate-50" /></div>
                        <div className="space-y-1.5">
                            <label className="text-[12.5px] font-semibold text-slate-700">Gender</label>
                            <select value={gender} onChange={e => setGender(e.target.value)} className="flex h-10 w-full rounded-md border border-[hsl(var(--input))] bg-slate-50 px-3 py-2 text-sm focus:outline-none">
                                <option value="unknown">Unknown</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
                            </select>
                        </div>
                        <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Birth Date</label><Input type="date" value={birthDate} onChange={e => setBirthDate(e.target.value)} className="bg-slate-50" /></div>
                    </div>
                </div>

                {/* Professional Credentials Expanded Layout Grid */}
                <div>
                    <h3 className="text-[11.5px] font-bold text-slate-400 tracking-wider uppercase mb-4 border-b border-slate-100 pb-2">Professional Credentials</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Medical License Number / Identifier</label><Input value={identifierValue} onChange={e => setIdentifierValue(e.target.value)} placeholder="e.g. LIC-9812401" className="bg-slate-50" /></div>
                        <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Qualifications / Degrees</label><Input value={qualificationText} onChange={e => setQualificationText(e.target.value)} placeholder="e.g. MD, PhD" className="bg-slate-50" /></div>
                        <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Role</label><Input value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Attending Physician" className="bg-slate-50" /></div>
                        <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Specialty</label><Input value={specialty} onChange={e => setSpecialty(e.target.value)} placeholder="e.g. Cardiovascular Medicine" className="bg-slate-50" /></div>
                    </div>
                </div>

                {/* Contact Information */}
                <div>
                    <h3 className="text-[11.5px] font-bold text-slate-400 tracking-wider uppercase mb-4 border-b border-slate-100 pb-2">Contact Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Phone Number</label><Input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="bg-slate-50" /></div>
                        <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Email Address</label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} className="bg-slate-50" /></div>
                    </div>
                </div>

                {/* Primary Address */}
                <div>
                    <h3 className="text-[11.5px] font-bold text-slate-400 tracking-wider uppercase mb-4 border-b border-slate-100 pb-2">Primary Address</h3>
                    <div className="space-y-5">
                        <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Address Line</label><Input value={addressLine} onChange={e => setAddressLine(e.target.value)} className="bg-slate-50" /></div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">City</label><Input value={city} onChange={e => setCity(e.target.value)} className="bg-slate-50" /></div>
                            <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">State / Province</label><Input value={state} onChange={e => setState(e.target.value)} className="bg-slate-50" /></div>
                            <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Postal Code</label><Input value={postalCode} onChange={e => setPostalCode(e.target.value)} className="bg-slate-50" /></div>
                            <div className="space-y-1.5"><label className="text-[12.5px] font-semibold text-slate-700">Country</label><Input value={country} onChange={e => setCountry(e.target.value)} className="bg-slate-50" /></div>
                        </div>
                    </div>
                </div>

                <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 mt-8">
                    <Button type="button" variant="outline" onClick={onCancel} className="w-24">Cancel</Button>
                    <Button type="submit" className="w-40 bg-blue-600 text-white hover:bg-blue-700">{loading ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Practitioner'}</Button>
                </div>
            </form>
        </div>
    );
}