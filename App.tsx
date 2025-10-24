
import React, { useState } from 'react';
import type { ImageFile } from './types';
import ImageUploader from './components/ImageUploader';
import Spinner from './components/Spinner';
import { fileToGenerativePart, generateBackgroundFromPrompt, editImageWithPrompt } from './services/geminiService';
import type { Part } from '@google/genai';

type BackgroundMode = 'upload' | 'generate';

const App: React.FC = () => {
  const [productImage, setProductImage] = useState<ImageFile | null>(null);
  const [backgroundImage, setBackgroundImage] = useState<ImageFile | null>(null);
  const [backgroundMode, setBackgroundMode] = useState<BackgroundMode>('upload');
  const [backgroundPrompt, setBackgroundPrompt] = useState<string>('');
  const [editPrompt, setEditPrompt] = useState<string>('Make the product pop with a cinematic feel.');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  const handleGenerate = async () => {
    if (!productImage) {
      setError('Please upload a product image to start.');
      return;
    }
    if (backgroundMode === 'generate' && !backgroundPrompt.trim()) {
      setError('Please enter a prompt to generate a background.');
      return;
    }
     if (!editPrompt.trim()) {
      setError('Please enter an editing prompt.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedImage(null);

    try {
      const productImagePart = await fileToGenerativePart(productImage.file);
      let backgroundImagePart: Part | null = null;
      
      if (backgroundMode === 'upload' && backgroundImage) {
        backgroundImagePart = await fileToGenerativePart(backgroundImage.file);
      } else if (backgroundMode === 'generate' && backgroundPrompt.trim()) {
        const generatedPart = await generateBackgroundFromPrompt(backgroundPrompt);
        backgroundImagePart = generatedPart;
      }
      
      const resultB64 = await editImageWithPrompt(productImagePart, backgroundImagePart, editPrompt);
      setGeneratedImage(`data:image/png;base64,${resultB64}`);

    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-gray-900 text-white min-h-screen font-sans">
      <div className="container mx-auto p-4 md:p-8">
        <header className="text-center mb-8 md:mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400">
              Gemini Image Studio
            </span>
          </h1>
          <p className="mt-4 text-lg text-gray-400 max-w-2xl mx-auto">
            Combine products with any background and edit with AI. Your vision, instantly realized.
          </p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12">
          {/* Controls Column */}
          <div className="flex flex-col gap-8 p-6 bg-gray-800/50 rounded-2xl border border-gray-700">
            <div>
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <span className="bg-violet-500 text-white rounded-full h-8 w-8 flex items-center justify-center font-bold text-sm">1</span>
                Upload Product Image
              </h2>
              <ImageUploader 
                id="product-uploader"
                title="Click to upload Product"
                onFileSelect={setProductImage}
                imagePreview={productImage?.previewUrl}
              />
            </div>

            <div>
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <span className="bg-violet-500 text-white rounded-full h-8 w-8 flex items-center justify-center font-bold text-sm">2</span>
                Choose Your Background
              </h2>
              <div className="flex border-b border-gray-700 mb-4">
                <button 
                  onClick={() => setBackgroundMode('upload')}
                  className={`px-4 py-2 font-medium transition-colors duration-200 ${backgroundMode === 'upload' ? 'text-violet-400 border-b-2 border-violet-400' : 'text-gray-400 hover:text-white'}`}
                >
                  Upload
                </button>
                <button 
                  onClick={() => setBackgroundMode('generate')}
                  className={`px-4 py-2 font-medium transition-colors duration-200 ${backgroundMode === 'generate' ? 'text-violet-400 border-b-2 border-violet-400' : 'text-gray-400 hover:text-white'}`}
                >
                  Generate with AI
                </button>
              </div>
              {backgroundMode === 'upload' ? (
                 <ImageUploader 
                    id="background-uploader"
                    title="Click to upload Background"
                    onFileSelect={setBackgroundImage}
                    imagePreview={backgroundImage?.previewUrl}
                  />
              ) : (
                <textarea
                  className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition"
                  rows={4}
                  placeholder="e.g., A futuristic city skyline at sunset, cyberpunk style"
                  value={backgroundPrompt}
                  onChange={(e) => setBackgroundPrompt(e.target.value)}
                />
              )}
            </div>
            
            <div>
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <span className="bg-violet-500 text-white rounded-full h-8 w-8 flex items-center justify-center font-bold text-sm">3</span>
                Describe Your Edit
              </h2>
              <textarea
                  className="w-full p-3 bg-gray-900 border border-gray-600 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition"
                  rows={4}
                  placeholder="e.g., Add a retro filter, remove the person in the background"
                  value={editPrompt}
                  onChange={(e) => setEditPrompt(e.target.value)}
              />
            </div>
            
            <button
              onClick={handleGenerate}
              disabled={isLoading}
              className="w-full py-4 px-6 text-lg font-bold text-white bg-gradient-to-r from-violet-600 to-indigo-600 rounded-lg hover:from-violet-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105"
            >
              {isLoading ? 'Generating...' : '✨ Generate Image'}
            </button>
          </div>

          {/* Result Column */}
          <div className="flex items-center justify-center p-6 bg-gray-800/50 rounded-2xl border border-gray-700 min-h-[40rem] relative overflow-hidden">
            {isLoading && (
              <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center z-10">
                <Spinner />
                <p className="mt-4 text-lg">Brewing your visual masterpiece...</p>
              </div>
            )}
            {error && (
              <div className="text-center text-red-400 p-4 bg-red-900/50 rounded-lg">
                <p className="font-bold text-lg">Oops! Something went wrong.</p>
                <p>{error}</p>
              </div>
            )}
            {!isLoading && !error && generatedImage && (
              <img src={generatedImage} alt="Generated result" className="object-contain w-full h-full max-h-[80vh] rounded-lg" />
            )}
            {!isLoading && !error && !generatedImage && (
              <div className="text-center text-gray-500">
                <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                <h3 className="mt-4 text-lg font-medium">Your generated image will appear here.</h3>
                <p className="mt-1 text-sm">Fill out the steps on the left to get started.</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
