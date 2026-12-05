import { MimoMascot } from '../mascot/MimoMascot';
import './journal-cards.css';
import React, { useEffect, useState } from "react";
import { ScrollArea } from "../../components/ui/scroll-area";
import ThoughtCard from "./ThoughtCard";
import { supabase } from "../auth/auth";
import { useRecoilState, useRecoilValue } from "recoil";
import { isThoughtUpdated, userState } from "../../app/state";
import { motion } from "framer-motion";
import { Button } from "../../components/ui/button";
import { Switch } from "../../components/ui/switch";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog";

import { toast } from 'react-hot-toast';
import { createThought as saveThought, listThoughts } from "./api";


function Vault() {
  const [content, setContent] = useState("");
  const userData = useRecoilValue(userState);
  const [thoughts, setThoughts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdated, setIsUpdated] = useRecoilState(isThoughtUpdated);
 

  const createThought = async () => {
    try {
      const res = await saveThought(content)
      if (res.data) {
        setContent("");
        toast("Thought Added!", {
          icon: "💭",
          className: "bg-white",
        });
        setIsUpdated(!isUpdated);
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to add thought");
    }
  };

  const getThoughts = async () => {
    setIsLoading(true);
    try {
      const res = await listThoughts()
      if(res.data)
      setThoughts(res.data);
    } catch (e) {
      console.error("Error fetching thoughts:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getThoughts();
  }, [isUpdated]);

  return (
    <div className="mimo-journal-page min-h-screen pb-12">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="sr-only">Journals</h1>
        {/* Content Section */}
        {isLoading ? (
          <div className="journal-loading" role="status">
            <div className="journal-loading-mascot" aria-hidden="true"><MimoMascot expression="thinking" /></div>
            <p>Gathering your thoughts<span className="thought-loading-dots" aria-hidden="true"><i /><i /><i /></span></p>
            <span className="sr-only">Loading journal entries</span>
          </div>
        ) : thoughts.length === 0 ? (
          <div className="meadow-empty-state">
            <h3 className="text-xl text-gray-600">No thoughts yet</h3>
            <p className="text-gray-500 mt-2">Choose New entry to begin.</p>
          </div>
        ) : (
          <div>
            <div className="journal-grid">
              {thoughts.map((thought, index) => (
                <motion.div
                  key={thought.id}
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ThoughtCard
                    time={thought.createdAt}
                    content={thought.content}
                    id={thought.id}
                    className="h-full"
                  />
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Add Button */}
        <Dialog>
          <DialogTrigger asChild>
            <button className="journal-write" type="button">＋ New entry</button>
          </DialogTrigger>
          <DialogContent className="journal-editor">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-medium text-gray-800">
                      New journal entry
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <textarea aria-label="Journal entry"
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      className="w-full h-32 p-4 rounded-xl bg-gray-50/80 
                               text-gray-800 resize-none transition-all
                               focus:outline-none focus:ring-2 focus:ring-green-200
                               placeholder:text-gray-400"
                      placeholder="What's on your mind?"
                    />
                    <div className="flex justify-between items-center">
                      {/* <div className="flex items-center gap-3">
                        <Switch className="bg-white shadow-sm" />
                        <label className="text-gray-600">Make Public</label>
                      </div> */}
                      <DialogClose asChild>
                        <Button
                          onClick={createThought}
                          className="bg-gray-900 hover:bg-gray-800 text-white"
                        >
                          Save
                        </Button>
                      </DialogClose>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
  
      </div>
    </div>
  );
}

export default Vault;