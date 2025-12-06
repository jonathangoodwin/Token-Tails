import React, { useState } from 'react';
import { PartnershipData } from '../types';
import { PixelButton, PixelCard, PixelBadge } from './RetroUI';
import { Trash2, Plus, ArrowLeft, Save, Calendar, FileText } from 'lucide-react';

interface AdminPanelProps {
  partnerships: PartnershipData[];
  availableCountries: string[];
  onUpdateStatus: (countryName: string, status: 'active' | 'pending') => void;
  onUpdateDetails: (countryName: string, description: string, since: string) => void;
  onRemove: (countryName: string) => void;
  onAdd: (countryName: string, status: 'active' | 'pending') => void;
  onBack: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ partnerships, availableCountries, onUpdateStatus, onUpdateDetails, onRemove, onAdd, onBack }) => {
  const [newCountryName, setNewCountryName] = useState('');
  const [newStatus, setNewStatus] = useState<'active' | 'pending'>('pending');

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCountryName.trim()) {
      onAdd(newCountryName.trim(), newStatus);
      setNewCountryName('');
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-4xl h-screen overflow-y-auto">
      <div className="sticky top-0 z-20 mb-6 bg-white/95 backdrop-blur p-4 border-4 border-indigo-200 pixel-shadow flex items-center justify-between">
        <h2 className="text-3xl font-bold text-indigo-900">DATABASE_ADMIN_PANEL</h2>
        <PixelButton onClick={onBack} variant="secondary" className="flex items-center gap-2">
          <ArrowLeft className="w-5 h-5" /> EXIT
        </PixelButton>
      </div>

      <div className="grid gap-8 pb-12">
        {/* Add New Record Section */}
        <PixelCard title="INITIALIZE NEW CONNECTION" className="bg-indigo-50">
          <form onSubmit={handleAddSubmit} className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1 w-full">
              <label className="block text-indigo-700 font-bold mb-1">COUNTRY NAME</label>
              <select 
                value={newCountryName}
                onChange={(e) => setNewCountryName(e.target.value)}
                className="w-full p-2 border-2 border-indigo-300 focus:border-pink-500 outline-none font-bold text-lg uppercase bg-white h-[50px]"
              >
                <option value="">-- SELECT TARGET REGION --</option>
                {availableCountries.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-full md:w-auto">
              <label className="block text-indigo-700 font-bold mb-1">INITIAL STATUS</label>
              <select 
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as any)}
                className="w-full p-2 border-2 border-indigo-300 focus:border-pink-500 outline-none font-bold text-lg uppercase bg-white h-[50px]"
              >
                <option value="active">SHELTERS LIVE</option>
                <option value="pending">SHELTERS COMING SOON</option>
              </select>
            </div>
            <PixelButton type="submit" variant="primary" className="w-full md:w-auto h-[50px]">
              <Plus className="w-5 h-5 inline mr-2" /> ADD NODE
            </PixelButton>
          </form>
        </PixelCard>

        {/* Active Nodes List */}
        <div className="space-y-6">
          <h3 className="text-2xl font-bold text-indigo-800 border-b-4 border-indigo-200 pb-2">ACTIVE NODES LIST</h3>
          
          {partnerships.map((p) => (
            <div key={p.countryName} className="bg-white border-4 border-indigo-100 p-6 pixel-shadow hover:border-indigo-300 transition-colors">
              <div className="flex flex-col md:flex-row gap-6">
                
                {/* Header / Meta Info */}
                <div className="md:w-1/3 border-b-2 md:border-b-0 md:border-r-2 border-indigo-50 pb-4 md:pb-0 md:pr-6 flex flex-col justify-between">
                  <div>
                    <h4 className="text-2xl font-bold text-indigo-900 mb-2">{p.countryName}</h4>
                    <div className="mb-4">
                      <select 
                        value={p.status}
                        onChange={(e) => onUpdateStatus(p.countryName, e.target.value as any)}
                        className={`
                          w-full p-2 border-2 font-bold uppercase cursor-pointer outline-none text-center
                          ${p.status === 'active' ? 'bg-yellow-100 text-yellow-800 border-yellow-300' : ''}
                          ${p.status === 'pending' ? 'bg-amber-100 text-amber-700 border-amber-300' : ''}
                        `}
                      >
                        <option value="active">SHELTERS LIVE</option>
                        <option value="pending">SHELTERS COMING SOON</option>
                      </select>
                    </div>
                  </div>
                  
                  <button 
                    onClick={() => onRemove(p.countryName)}
                    className="flex items-center justify-center gap-2 text-red-400 hover:text-red-600 p-2 hover:bg-red-50 border-2 border-transparent hover:border-red-200 transition-all w-full"
                    title="Delete Record"
                  >
                    <Trash2 className="w-5 h-5" /> DELETE RECORD
                  </button>
                </div>

                {/* Editable Details */}
                <div className="flex-1 space-y-4">
                  <div>
                    <label className="text-indigo-400 text-sm font-bold flex items-center gap-2 mb-1">
                      <FileText className="w-4 h-4" /> DESCRIPTION
                    </label>
                    <textarea 
                      value={p.description}
                      onChange={(e) => onUpdateDetails(p.countryName, e.target.value, p.since || '')}
                      className="w-full p-3 border-2 border-indigo-100 focus:border-indigo-400 focus:bg-indigo-50 outline-none min-h-[80px] text-lg leading-snug text-indigo-800"
                      placeholder="Enter partnership details..."
                    />
                  </div>

                  <div>
                    <label className="text-indigo-400 text-sm font-bold flex items-center gap-2 mb-1">
                      <Calendar className="w-4 h-4" /> ESTABLISHED DATE
                    </label>
                    <input 
                      type="text"
                      value={p.since}
                      onChange={(e) => onUpdateDetails(p.countryName, p.description, e.target.value)}
                      className="w-full p-2 border-2 border-indigo-100 focus:border-indigo-400 focus:bg-indigo-50 outline-none text-lg text-indigo-800"
                      placeholder="e.g. 1999"
                    />
                  </div>
                </div>

              </div>
            </div>
          ))}

          {partnerships.length === 0 && (
            <div className="p-8 text-center text-indigo-400 italic border-4 border-dashed border-indigo-200 bg-indigo-50/50">
              No active data nodes found in memory.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;