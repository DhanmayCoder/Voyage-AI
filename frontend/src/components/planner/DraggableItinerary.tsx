'use client';

import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { GripVertical, Clock, DollarSign, MapPin, Activity as ActivityIcon, Edit2, Trash2 } from 'lucide-react';

interface Activity {
  id?: string;
  time: string;
  name: string;
  description: string;
  duration: string;
  cost: number;
  location: string;
  type: string;
}

interface DayPlan {
  day: number;
  title: string;
  activities: Activity[];
}

interface DraggableItineraryProps {
  days: DayPlan[];
  onUpdate: (days: DayPlan[]) => void;
  isEditable?: boolean;
}

export function DraggableItinerary({ days, onUpdate, isEditable = true }: DraggableItineraryProps) {
  const [draggedItem, setDraggedItem] = useState<{ dayIndex: number; activityIndex: number } | null>(null);
  const [dragOverItem, setDragOverItem] = useState<{ dayIndex: number; activityIndex: number } | null>(null);
  
  const handleDragStart = (e: React.DragEvent, dayIndex: number, activityIndex: number) => {
    if (!isEditable) return;
    setDraggedItem({ dayIndex, activityIndex });
    // Make it look nice while dragging
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      // Set a ghost image or just let default happen
      const el = e.target as HTMLElement;
      el.style.opacity = '0.5';
    }
  };

  const handleDragEnter = (e: React.DragEvent, dayIndex: number, activityIndex: number) => {
    if (!isEditable) return;
    e.preventDefault();
    setDragOverItem({ dayIndex, activityIndex });
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!isEditable) return;
    e.preventDefault(); // Necessary to allow dropping
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!isEditable || !draggedItem || !dragOverItem) return;
    e.preventDefault();

    const newDays = [...days];
    const sourceDay = { ...newDays[draggedItem.dayIndex] };
    const targetDay = { ...newDays[dragOverItem.dayIndex] };
    
    // Copy activities arrays
    sourceDay.activities = [...sourceDay.activities];
    if (draggedItem.dayIndex !== dragOverItem.dayIndex) {
      targetDay.activities = [...targetDay.activities];
    }

    // Remove from source
    const [movedItem] = sourceDay.activities.splice(draggedItem.activityIndex, 1);

    // Add to target
    if (draggedItem.dayIndex === dragOverItem.dayIndex) {
      sourceDay.activities.splice(dragOverItem.activityIndex, 0, movedItem);
      newDays[draggedItem.dayIndex] = sourceDay;
    } else {
      targetDay.activities.splice(dragOverItem.activityIndex, 0, movedItem);
      newDays[draggedItem.dayIndex] = sourceDay;
      newDays[dragOverItem.dayIndex] = targetDay;
    }

    onUpdate(newDays);
    setDraggedItem(null);
    setDragOverItem(null);
    
    const el = e.target as HTMLElement;
    el.style.opacity = '1';
  };

  const handleDragEnd = (e: React.DragEvent) => {
    setDraggedItem(null);
    setDragOverItem(null);
    const el = e.target as HTMLElement;
    el.style.opacity = '1';
  };

  const removeActivity = (dayIndex: number, activityIndex: number) => {
    const newDays = [...days];
    newDays[dayIndex] = { ...newDays[dayIndex] };
    newDays[dayIndex].activities = [...newDays[dayIndex].activities];
    newDays[dayIndex].activities.splice(activityIndex, 1);
    onUpdate(newDays);
  };

  return (
    <div className="space-y-8">
      {days.map((day, dIndex) => (
        <div key={dIndex} className="glass-card overflow-hidden">
          <div className="bg-surface-100 dark:bg-surface-800 p-4 border-b border-surface-200 dark:border-surface-700 flex items-center justify-between">
            <h3 className="font-bold font-heading text-lg flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg gradient-primary text-white flex items-center justify-center text-sm">
                D{day.day}
              </span>
              {day.title}
            </h3>
          </div>
          
          <div 
            className="p-4 space-y-3 min-h-[100px]"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onDragEnter={(e) => handleDragEnter(e, dIndex, day.activities.length)}
          >
            {day.activities.length === 0 ? (
              <div className="h-full flex items-center justify-center text-surface-400 text-sm border-2 border-dashed border-surface-200 dark:border-surface-700 rounded-xl py-6">
                Drag activities here
              </div>
            ) : (
              day.activities.map((activity, aIndex) => (
                <motion.div
                  key={`${dIndex}-${aIndex}-${activity.name}`}
                  layout
                  draggable={isEditable}
                  onDragStart={(e: any) => handleDragStart(e, dIndex, aIndex)}
                  onDragEnter={(e: any) => handleDragEnter(e, dIndex, aIndex)}
                  onDragEnd={(e: any) => handleDragEnd(e)}
                  onDragOver={(e: any) => handleDragOver(e)}
                  onDrop={(e: any) => handleDrop(e)}
                  className={`relative flex items-start gap-4 p-4 rounded-xl border transition-all ${
                    isEditable ? 'cursor-grab active:cursor-grabbing hover:border-primary-300 dark:hover:border-primary-700' : ''
                  } ${
                    dragOverItem?.dayIndex === dIndex && dragOverItem?.activityIndex === aIndex
                      ? 'border-t-4 border-t-primary-500 border-surface-200 dark:border-surface-700' 
                      : 'border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900/50'
                  } ${
                    draggedItem?.dayIndex === dIndex && draggedItem?.activityIndex === aIndex
                      ? 'opacity-50' : 'opacity-100'
                  }`}
                >
                  {isEditable && (
                    <div className="mt-1 text-surface-400">
                      <GripVertical className="w-5 h-5" />
                    </div>
                  )}
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className="font-bold text-sm truncate">{activity.name}</h4>
                      {isEditable && (
                        <button
                          onClick={() => removeActivity(dIndex, aIndex)}
                          className="p-1 rounded-md text-surface-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    
                    <p className="text-sm text-surface-600 dark:text-surface-300 line-clamp-2 mb-3">
                      {activity.description}
                    </p>
                    
                    <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-surface-500">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {activity.time} ({activity.duration})
                      </span>
                      {activity.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {activity.location}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <DollarSign className="w-3.5 h-3.5" /> {activity.cost}
                      </span>
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-200 dark:bg-surface-800 text-surface-700 dark:text-surface-300">
                        <ActivityIcon className="w-3 h-3" /> {activity.type}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
