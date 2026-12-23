// ./js/components/menu.js (1712_R458) - CertiFly Slide-over Menu Navigation & Sub-pane Drawer Engine

export const menuHTML = `
<!-- DIMMED BACKDROP OVERLAY -->
<div id="bottom-sheet-overlay" class="fixed inset-0 bg-black/60 backdrop-blur-xs z-70 hidden opacity-0 transition-opacity duration-300"></div>

<!-- FLOATING MENU CONTAINER -->
<div id="bottom-sheet-menu" class="fixed bottom-3 left-2.5 right-2.5 z-80 bg-white dark:bg-slate-900 rounded-3xl shadow-md transform translate-y-[120%] transition-transform duration-300 ease-out max-w-md mx-auto border border-slate-100 dark:border-slate-800 flex flex-col hidden h-[82vh] max-h-[85vh] touch-none overflow-hidden">
  
  <!-- Interactive Drag Handle / Grabber -->
  <div id="sheet-drag-handle" class="w-full py-3 cursor-grab active:cursor-grabbing flex items-center justify-center shrink-0 select-none">
    <div class="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full"></div>
  </div>

  <!-- CONTAINER CONTENT AREA -->
  <div id="sheet-content" class="relative w-full flex-1 overflow-y-auto overflow-x-hidden pb-6 px-3">

    <!-- PANE 1: MAIN CATEGORIES -->
    <div id="pane-main" class="w-full transition-opacity duration-300 ease-in-out opacity-100 pointer-events-auto">
      <div class="flex flex-col gap-2.5 px-1">
        <!-- Category 0: My Profile -->
        <button class="nav-item-btn w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-100 dark:border-slate-700/60 active:scale-[0.98] transition-all cursor-pointer" data-target="pane-profile">
          <div class="flex items-center gap-3.5">
            <div class="p-2.5 bg-slate-200/80 dark:bg-slate-700/60 text-slate-700 dark:text-slate-200 rounded-xl">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"></path></svg>
            </div>
            <div class="text-left">
              <div class="text-xs font-bold text-slate-800 dark:text-slate-100">My Credentials</div>
              <div class="text-[10px] text-slate-400">Licence, Attestation, QS & Passport</div>
            </div>
          </div>
          <svg class="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"></path></svg>
        </button>

        <!-- Category 1: App Preferences -->
        <button class="nav-item-btn w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-100 dark:border-slate-700/60 active:scale-[0.98] transition-all cursor-pointer" data-target="pane-settings">
          <div class="flex items-center gap-3.5">
            <div class="p-2.5 bg-slate-200/80 dark:bg-slate-700/60 text-slate-700 dark:text-slate-200 rounded-xl">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.559.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.894.149c-.424.07-.764.383-.929.78-.165.398-.143.854.107 1.204l.527.738c.32.447.27 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.398.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527a1.125 1.125 0 01-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.272-.806.108-1.204-.165-.397-.506-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.108-1.204l-.526-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z"></path><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
            </div>
            <div class="text-left">
              <div class="text-xs font-bold text-slate-800 dark:text-slate-100">App Preferences</div>
              <div class="text-[10px] text-slate-400">App theme, font scaling &amp; alerts</div>
            </div>
          </div>
          <svg class="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"></path></svg>
        </button>

        <!-- Category 2: Data & Storage -->
        <button class="nav-item-btn w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-100 dark:border-slate-700/60 active:scale-[0.98] transition-all cursor-pointer" data-target="pane-storage">
          <div class="flex items-center gap-3.5">
            <div class="p-2.5 bg-slate-200/80 dark:bg-slate-700/60 text-slate-700 dark:text-slate-200 rounded-xl">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 5.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125"></path></svg>
            </div>
            <div class="text-left">
              <div class="text-xs font-bold text-slate-800 dark:text-slate-100">Data &amp; Storage</div>
              <div class="text-[10px] text-slate-400">Scan history & attestation limits, backup</div>
            </div>
          </div>
          <svg class="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"></path></svg>
        </button>

        <!-- Category 3: About & Support -->
        <button class="nav-item-btn w-full flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-100 dark:border-slate-700/60 active:scale-[0.98] transition-all cursor-pointer" data-target="pane-about">
          <div class="flex items-center gap-3.5">
            <div class="p-2.5 bg-slate-200/80 dark:bg-slate-700/60 text-slate-700 dark:text-slate-200 rounded-xl">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"></path></svg>
            </div>
            <div class="text-left">
              <div class="text-xs font-bold text-slate-800 dark:text-slate-100">About &amp; Support</div>
              <div class="text-[10px] text-slate-400">About, Guides & Feedback</div>
            </div>
          </div>
          <svg class="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"></path></svg>
        </button>
      </div>
    </div>

    <!-- SUB-PANE 0: MY PROFILE (COLLAPSIBLE ACCORDIONS) -->
    <div id="pane-profile" class="sub-pane absolute top-0 left-0 w-full transition-all duration-300 ease-in-out px-3 py-1 translate-x-full opacity-0 pointer-events-none hidden">
      <button class="back-btn flex items-center gap-1.5 text-xs font-extrabold text-blue-600 dark:text-blue-400 mb-3 px-1 cursor-pointer">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"></path></svg> Back
      </button>
      
      <h3 class="text-base font-bold text-slate-800 dark:text-slate-100 mb-3.5 px-1 tracking-normal">My Credentials</h3>

      <div class="flex flex-col gap-2.5">
        <!-- ACCORDION 1: DIGITAL LICENCE SOURCE (DEFAULT EXPANDED) -->
        <div class="accordion-card bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-100 dark:border-slate-700/60 overflow-hidden shadow-xs">
          <button type="button" class="accordion-header w-full p-2.5 flex items-center justify-between text-left cursor-pointer" onclick="if(typeof toggleProfileAccordionSection === 'function') toggleProfileAccordionSection('licence');">
            <div class="flex items-center gap-2.5">
              <div class="p-0.5 text-slate-600 dark:text-slate-300">
                <svg class="w-4 h-4" fill="currentColor" stroke="none" viewBox="0 0 24 24" stroke-width="1"><path fill="currentColor" d="M14 13h5v-2h-5zm0-3h5V8h-5zm-9 6h8v-.55q0-1.125-1.1-1.787T9 13t-2.9.663T5 15.45zm5.413-4.587Q11 10.825 11 10t-.587-1.412T9 8t-1.412.588T7 10t.588 1.413T9 12t1.413-.587M4 20q-.825 0-1.412-.587T2 18V6q0-.825.588-1.412T4 4h16q.825 0 1.413.588T22 6v12q0 .825-.587 1.413T20 20zm0-2h16V6H4zm0 0V6z"></path></svg>
              </div>
              <span class="text-xs font-bold text-slate-800 dark:text-slate-100">Digital Licence</span>
            </div>
            <svg id="arrow-licence" class="w-4 h-4 text-slate-400 transition-transform duration-300 transform rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" style="transform: rotate(0deg);"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path></svg>
          </button>

          <div id="section-content-licence" class="p-3.5 pt-0 border-t border-slate-200/60 dark:border-slate-700/50 hidden" style="height: 0px; opacity: 0;">
            <label class="text-[10px] font-extrabold text-slate-400 uppercase block my-2.5">Digital Licence Source</label>

            <div class="grid grid-cols-2 gap-2 mb-3">
              <button id="profile-mode-qr-btn" type="button" class="py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z"></path><path stroke-linecap="round" stroke-linejoin="round" d="M6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75v-.75ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h.75v.75h-.75v-.75ZM13.5 19.5h.75v.75h-.75v-.75ZM19.5 13.5h.75v.75h-.75v-.75ZM19.5 19.5h.75v.75h-.75v-.75ZM16.5 16.5h.75v.75h-.75v-.75Z"></path></svg>
                Scan Licence QR
              </button>

              <button id="profile-mode-url-btn" type="button" class="py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 bg-blue-600 text-white shadow-sm cursor-pointer">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"></path></svg>
                Paste URL
              </button>
            </div>

            <div id="profile-source-container" class="w-full">
              <div id="profile-qr-box" class="flex flex-col gap-2 hidden">
                <div id="profile-qr-reader-container" class="w-full overflow-hidden rounded-2xl bg-slate-900 aspect-square flex items-center justify-center relative shadow-inner">
                  <video id="profile-qr-video" class="w-full h-full object-cover" playsinline="" webkit-playsinline="" muted="" disablepictureinpicture="" style="transform: none;"></video>
                  <div id="profile-qr-reticle" class="absolute w-44 h-44 border-2 border-dotted border-white/80 rounded-2xl pointer-events-none transition-all shadow-[0_0_0_9999px_rgba(15,23,42,0.45)]"></div>
                  <div class="absolute bottom-4 inset-x-0 flex justify-center pointer-events-none z-10">
                    <span id="profile-qr-guidance-pill" class="text-[10px] font-bold text-white bg-black/75 px-3.5 py-1.5 rounded-2xl backdrop-blur-md uppercase tracking-wider shadow-sm text-center border border-white/10 leading-tight flex flex-col items-center gap-0.5"><span>Place QR code within scan area</span><span class="text-[9px] text-slate-300 font-medium normal-case tracking-normal">Avoid glare &amp; shadows</span></span>
                  </div>
                </div>

                <div id="profile-scanner-controls" class="flex-col gap-2 mt-1 hidden">
                  <button id="profile-stop-qr-btn" type="button" class="w-full bg-slate-900 hover:bg-slate-950 text-white font-bold py-2.5 px-3 rounded-xl transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer hidden">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5.25 7.5A2.25 2.25 0 017.5 5.25h9a2.25 2.25 0 012.25 2.25v9a2.25 2.25 0 01-2.25 2.25h-9a2.25 2.25 0 01-2.25-2.25v-9z"></path></svg>
                    Stop Scanner
                  </button>

                  <div class="grid grid-cols-2 gap-2">
                    <button id="profile-cycle-btn" type="button" class="py-2 px-3 bg-slate-200/80 dark:bg-slate-700/80 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-bold rounded-xl transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                      <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"></path></svg>
                      Switch Lens
                    </button>

                    <button id="profile-upload-qr-btn" type="button" class="py-2 px-3 bg-slate-200/80 dark:bg-slate-700/80 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-bold rounded-xl transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                      <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"></path></svg>
                      Scan Photo
                    </button>
                  </div>

                  <button id="profile-torch-btn" type="button" class="w-full py-2 px-3 bg-slate-200/80 dark:bg-slate-700/80 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-bold rounded-xl transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"></path></svg>
                    Flashlight
                  </button>

                  <input type="file" id="profile-qr-file-input" accept="image/*" class="hidden">
                </div>
              </div>

              <div id="profile-url-box" class="flex flex-col gap-2">
                <div class="relative w-full">
                  <input type="url" id="profile-url-input" placeholder="https://eclipse.caam.gov.my/ELICENSING/..." class="w-full p-2.5 pr-8 rounded-xl border text-xs font-semibold focus:outline-none transition-all bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100">
                  <button id="profile-url-clear-btn" type="button" class="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer hidden" title="Clear URL">
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"></path></svg>
                  </button>
                </div>
                <p class="text-[9px] text-slate-400">Scan or paste your official eCLIPSE QR or URL</p>
              </div>
            </div>
          </div>
        </div>

        <!-- ACCORDION 2: COMPANY FLIGHT DOCUMENTS (PDF) (SIDE-BY-SIDE GRID) -->
        <div class="accordion-card bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-100 dark:border-slate-700/60 overflow-hidden shadow-xs">
          <button type="button" class="accordion-header w-full p-2.5 flex items-center justify-between text-left cursor-pointer" onclick="if(typeof toggleProfileAccordionSection === 'function') toggleProfileAccordionSection('docs');">
            <div class="flex items-center gap-2.5">
              <div class="p-0.5 text-slate-600 dark:text-slate-300">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"></path></svg>
              </div>
              <span class="text-xs font-bold text-slate-800 dark:text-slate-100">Company Documents (PDF)</span>
            </div>
            <svg id="arrow-docs" class="w-4 h-4 text-slate-400 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" style="transform: rotate(0deg);"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path></svg>
          </button>

          <div id="section-content-docs" class="p-3.5 pt-0 border-t border-slate-200/60 dark:border-slate-700/50 hidden" style="height: 0px; opacity: 0;">
            <div class="grid grid-cols-2 gap-2 my-2.5">
              <!-- Left Col: Attestation PDF -->
              <div class="flex flex-col gap-1.5 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <label class="text-[9px] font-extrabold text-slate-400 uppercase truncate">e-Attestation</label>
                <label for="profile-pdf-file" class="cursor-pointer bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:border-blue-500 transition-colors">
                  <span id="profile-pdf-label" class="truncate">Select PDF...</span>
                  <svg class="w-3.5 h-3.5 text-blue-600 shrink-0 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"></path></svg>
                </label>
                <input type="file" id="profile-pdf-file" accept=".pdf" class="hidden">
                <div id="profile-pdf-badge" class="text-[9px] text-emerald-600 font-extrabold flex items-center gap-1 hidden">
                  <span id="profile-pdf-status-text">Attestation PDF saved</span>
                </div>
              </div>

              <!-- Right Col: Qualification Slip PDF -->
              <div class="flex flex-col gap-1.5 bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <label class="text-[9px] font-extrabold text-slate-400 uppercase truncate">Qualification Slip</label>
                <label for="profile-qs-pdf-file" class="cursor-pointer bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:border-blue-500 transition-colors">
                  <span id="profile-qs-pdf-label" class="truncate">Select PDF...</span>
                  <svg class="w-3.5 h-3.5 text-blue-600 shrink-0 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"></path></svg>
                </label>
                <input type="file" id="profile-qs-pdf-file" accept=".pdf" class="hidden">
                <div id="profile-qs-pdf-badge" class="hidden text-[9px] text-emerald-600 font-extrabold flex items-center gap-1">
                  <span id="profile-qs-pdf-status-text">QS PDF saved</span>
                </div>
              </div>
            </div>
            <p class="text-[9px] text-slate-400">Upload your MAB e-Attestation and Qualification Slip PDFs</p>
          </div>
        </div>

        <!-- ACCORDION 3: PASSPORT CLEARANCE DETAILS -->
        <div class="accordion-card bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-100 dark:border-slate-700/60 overflow-hidden shadow-xs">
          <button type="button" class="accordion-header w-full p-2.5 flex items-center justify-between text-left cursor-pointer" onclick="if(typeof toggleProfileAccordionSection === 'function') toggleProfileAccordionSection('passport');">
            <div class="flex items-center gap-2.5">
              <div class="p-0.5 text-slate-600 dark:text-slate-300">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5"><path stroke-linejoin="round" d="M4 6H17C18.6569 6 20 7.34315 20 9V19C20 20.6569 18.6569 22 17 22H7C5.34315 22 4 20.6569 4 19V6ZM4 6V5"></path><circle cx="12" cy="13" r="3"></circle><path stroke-linejoin="round" d="M18 6.00002H5.07107C4.47953 6.00002 4 5.52049 4 4.92895C4 4.39594 4.39193 3.94403 4.91959 3.86865L15.7172 2.32614C16.922 2.15402 18 3.08894 18 4.30604V6.00002Z"></path><path d="M10 19H14"></path></svg>
              </div>
              <span class="text-xs font-bold text-slate-800 dark:text-slate-100">Passport Details</span>
            </div>
            <svg id="arrow-passport" class="w-4 h-4 text-slate-400 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" style="transform: rotate(0deg);"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path></svg>
          </button>

          <div id="section-content-passport" class="p-3.5 pt-0 border-t border-slate-200/60 dark:border-slate-700/50 hidden" style="height: 0px; opacity: 0;">
            <div class="grid grid-cols-2 gap-2.5 my-2.5">
              <div>
                <span class="text-[9px] text-slate-400 font-semibold block mb-1">Passport Number</span>
                <input type="text" id="profile-passport-no" maxlength="12" placeholder="e.g. A12345678" class="w-full p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none uppercase tracking-wider transition-all">
              </div>

              <div>
                <span class="text-[9px] text-slate-400 font-semibold block mb-1">Expiry Date</span>
                <button type="button" id="btn-passport-expiry-trigger" class="efb-date-trigger w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-500 rounded-xl p-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 text-left flex items-center justify-between cursor-pointer active:scale-[0.99]" onclick="openEfbDatePicker('profile-passport-expiry', 'PASSPORT EXPIRY DATE')">
                  <span id="profile-passport-expiry-display" class="font-sans text-slate-700 dark:text-slate-300">Select Expiry</span>
                  <svg class="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                </button>
                <input type="hidden" id="profile-passport-expiry" value="">
              </div>
            </div>
            <p class="text-[9px] text-slate-400">Enter your passport number and expiry</p>
          </div>
        </div>
      </div>

      <!-- Action Buttons (Solid Colored) -->
      <div class="px-1 flex flex-col gap-2 pt-3 py-3">
        <button id="profile-save-btn" type="button" class="w-full p-3.5 bg-slate-600 hover:bg-slate-700 active:scale-[0.98] text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer">Save Credentials</button>

        <button id="profile-clear-btn" type="button" class="w-full p-3.5 bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer">
          Clear Credentials
        </button>
      </div>
    </div>

    <!-- SUB-PANE 1: APP PREFERENCES -->
    <div id="pane-settings" class="sub-pane absolute top-0 left-0 w-full transition-all duration-300 ease-in-out px-3 py-1 translate-x-full opacity-0 pointer-events-none hidden">
      <button class="back-btn flex items-center gap-1.5 text-xs font-extrabold text-blue-600 dark:text-blue-400 mb-3 px-1 cursor-pointer">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"></path></svg> Back
      </button>

      <h3 class="text-base font-bold text-slate-800 dark:text-slate-100 mb-3.5 px-1 tracking-normal">App Display &amp; Preferences</h3>

      <div class="flex flex-col gap-3.5">
        <div class="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs">
          <label class="text-[10px] font-extrabold text-slate-400 uppercase block mb-2">Appearance Theme</label>
          <div class="grid grid-cols-3 gap-1 bg-slate-200 dark:bg-slate-900 p-1 rounded-xl">
            <button id="theme-pill-light" type="button" class="theme-pill-btn py-2 px-2 text-xs rounded-lg transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 font-bold">Light</button>
            <button id="theme-pill-dark" type="button" class="theme-pill-btn py-2 px-2 text-xs rounded-lg transition-all bg-blue-600 text-white shadow-xs font-extrabold">Dark</button>
            <button id="theme-pill-system" type="button" class="theme-pill-btn py-2 px-2 text-xs rounded-lg transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 font-bold">System</button>
          </div>
        </div>

        <div class="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs">
          <label class="text-[10px] font-extrabold text-slate-400 uppercase block mb-2">Text Font Scaling</label>
          <div class="grid grid-cols-3 gap-1 bg-slate-200 dark:bg-slate-900 p-1 rounded-xl">
            <button id="text-pill-std" type="button" class="text-pill-btn py-2 px-2 rounded-lg transition-all flex items-center justify-center bg-blue-600 text-white shadow-xs font-extrabold"><span class="text-[10px] font-bold">A</span></button>
            <button id="text-pill-lg" type="button" class="text-pill-btn py-2 px-2 rounded-lg transition-all flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 font-bold"><span class="text-xs font-bold">A</span></button>
            <button id="text-pill-xl" type="button" class="text-pill-btn py-2 px-2 rounded-lg transition-all flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 font-bold"><span class="text-sm font-extrabold">A</span></button>
          </div>
        </div>

        <div class="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs">
          <label class="text-[10px] font-extrabold text-slate-400 uppercase block mb-2">Expiry Warning Threshold</label>
          <div class="grid grid-cols-3 gap-1 bg-slate-200 dark:bg-slate-900 p-1 rounded-xl">
            <button id="threshold-pill-30" type="button" class="threshold-pill-btn py-2 px-2 text-xs rounded-lg transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 font-bold">30 Days</button>
            <button id="threshold-pill-60" type="button" class="threshold-pill-btn py-2 px-2 text-xs rounded-lg transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 font-bold">60 Days</button>
            <button id="threshold-pill-90" type="button" class="threshold-pill-btn py-2 px-2 text-xs rounded-lg transition-all bg-blue-600 text-white shadow-xs font-extrabold">90 Days</button>
          </div>
          <p class="text-[9px] text-slate-400 pt-1">Set minimum days before expiry threshold </p>
        </div>

        <div class="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs">
          <label class="text-[10px] font-extrabold text-slate-400 uppercase block mb-2">Event Overlays</label>
          <div class="grid grid-cols-2 gap-1 bg-slate-200 dark:bg-slate-900 p-1 rounded-xl">
            <button id="festive-pill-enable" type="button" class="festive-pill-btn py-2 px-2 text-xs font-bold rounded-lg transition-all bg-blue-600 text-white shadow-xs cursor-pointer">Enabled</button>
            <button id="festive-pill-disable" type="button" class="festive-pill-btn py-2 px-2 text-xs font-bold rounded-lg transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 cursor-pointer">Disabled</button>
          </div>
          <p class="text-[9px] text-slate-400 pt-1">Festive or event overlays (experimental)</p>
        </div>
      </div>
    </div>

    <!-- SUB-PANE 2: DATA & STORAGE -->
    <div id="pane-storage" class="sub-pane absolute top-0 left-0 w-full transition-all duration-300 ease-in-out px-3 py-1 translate-x-full opacity-0 pointer-events-none hidden">
      <button class="back-btn flex items-center gap-1.5 text-xs font-extrabold text-blue-600 dark:text-blue-400 mb-3 px-1 cursor-pointer">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"></path></svg> Back
      </button>

      <h3 class="text-base font-bold text-slate-800 dark:text-slate-100 mb-3.5 px-1 tracking-normal">Data &amp; Storage Management</h3>

      <div class="flex flex-col gap-3.5">
        <div class="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs">
          <label class="text-[10px] font-extrabold text-slate-400 uppercase block mb-2">Scan History Storage Limit</label>
          <div class="grid grid-cols-3 gap-1 bg-slate-200 dark:bg-slate-900 p-1 rounded-xl">
            <button id="history-limit-10" type="button" class="history-limit-pill-btn py-2 px-2 text-xs rounded-lg transition-all bg-blue-600 text-white shadow-xs font-extrabold">10 Items</button>
            <button id="history-limit-20" type="button" class="history-limit-pill-btn py-2 px-2 text-xs rounded-lg transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 font-bold">20 Items</button>
            <button id="history-limit-30" type="button" class="history-limit-pill-btn py-2 px-2 text-xs rounded-lg transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 font-bold">30 Items</button>
          </div>
          <p class="text-[9px] text-slate-400 pt-1">Set the local scan history item limit</p>
        </div>

        <div class="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs">
          <label class="text-[10px] font-extrabold text-slate-400 uppercase block mb-2">e-Attestation Freshness Limit (MAB PDF)</label>
          <div class="grid grid-cols-2 gap-1 bg-slate-200 dark:bg-slate-900 p-1 rounded-xl">
            <button id="freshness-limit-14" type="button" class="freshness-limit-pill-btn py-2 px-2 text-xs rounded-lg transition-all text-slate-600 dark:text-slate-300 hover:text-slate-900 font-bold bg-transparent">14 Days</button>
            <button id="freshness-limit-30" type="button" class="freshness-limit-pill-btn py-2 px-2 text-xs rounded-lg transition-all bg-blue-600 text-white shadow-xs font-extrabold">30 Days (Default)</button>
          </div>
          <p class="text-[9px] text-slate-400 pt-1">Set e-Attestation PDF recency limit for the Dashboard</p>
        </div>

        <!-- Encrypted Full Backup & Restore (.cfb) -->
        <div class="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs">
          <div class="flex items-center justify-between mb-2">
            <label class="text-[10px] font-extrabold text-slate-400 uppercase block">Encrypted Full Backup (.cfb)</label>
            <span class="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">AES-256</span>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button id="storage-export-cfb-btn" type="button" class="py-2.5 px-3 text-xs font-bold text-slate-800 dark:text-slate-100 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 active:scale-[0.98] rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"></path></svg>
              <span>Export .cfb</span>
            </button>
            <button id="storage-restore-cfb-btn" type="button" class="py-2.5 px-3 text-xs font-bold text-slate-800 dark:text-slate-100 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 active:scale-[0.98] rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"></path></svg>
              <span>Restore .cfb</span>
            </button>
          </div>
          <input type="file" id="storage-restore-cfb-input" accept=".cfb,.json,application/json,*/*" class="hidden">
          <p class="text-[9px] text-slate-400 pt-2">Includes credentials, PDFs, history &amp; settings. <span class="font-bold">Passphrase cannot be recovered if forgotten.</span></p>
        </div>

        <!-- Data Action Buttons (Solid Colored) -->
        <div class="px-1 flex flex-col gap-2.5 pt-1 pb-3">
          <button id="storage-clear-history-btn" type="button" class="w-full p-3.5 text-xs font-bold text-white bg-slate-600 hover:bg-slate-700 active:scale-[0.98] rounded-xl transition-all shadow-xs flex items-center justify-center cursor-pointer">Clear Recent Scan History</button>
          <button id="storage-reset-all-btn" type="button" class="w-full p-3.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-[0.98] rounded-xl transition-all shadow-xs flex items-center justify-center cursor-pointer">Reset All Application Data</button>
        </div>
      </div>
    </div>

    <!-- SUB-PANE 3: ABOUT CERTIFLY -->
    <div id="pane-about" class="sub-pane absolute top-0 left-0 w-full transition-all duration-300 ease-in-out px-3 py-1 translate-x-full opacity-0 pointer-events-none hidden">
      <button class="back-btn flex items-center gap-1.5 text-xs font-extrabold text-blue-600 dark:text-blue-400 mb-3 px-1 cursor-pointer">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"></path></svg> Back
      </button>

      <h3 class="text-base font-bold text-slate-800 dark:text-slate-100 mb-3.5 px-1 tracking-normal">About &amp; Support</h3>

      <div class="flex flex-col gap-3.5 pb-3">
        <!-- Brand Card with 14-Tap Trigger & Centered Tagline -->
        <div id="brand-card-about" class="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs text-center flex flex-col items-center select-none" onclick="if(typeof handleBrandCardTap === 'function') handleBrandCardTap();">
          <div class="flex flex-col-1 gap-4 justify-between w-full">      
            <div class="flex flex-col justify-between">
              <div class="flex-none h-24 w-24 bg-[url('../assets/icons/icon-192.png')] bg-cover bg-center bg-no-repeat rounded-2xl"></div>
          
          <p class="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 mt-2">V2.1.0<br>(2612)</p>
              
              </div>
            <div class="text-start">      
              <h4 class="relative text-sm font-bold text-slate-800 dark:text-slate-100 italic tracking-tight pb-1">CertiFly<span class="align-super absolute -top-0 -right-1.7"><svg xmlns="http://w3.org" viewBox="0 0 24 24" width="8" height="8" fill="currentColor">
              <path d="M1.946 9.315c-.522-.174-.527-.455.01-.634l19.087-6.362c.529-.176.832.12.684.638l-5.454 19.086c-.15.529-.455.547-.679.045L12 14l6-8-8 6-8.054-2.685z"></path></svg></span>
              <span class="relative text-[10px] align-middle italic font-medium text-slate-500 dark:text-slate-400 text-start"></span>
              <span class="text-[10px] text-slate-600 dark:text-slate-400 pl-4">by pilots, for pilots..</span></h4>
              <p class="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase pt-1">DISCLAIMER</p>
              <p class="text-[10px] text-slate-800 dark:text-slate-200">CertiFly is a supplementary tool designed to support compliance and operational efficiency. Flight crew remain responsible for verifying all licence, qualification, and recency details against official records using established cross-checking procedures.</p>
            </div>    
          </div>
        </div>

        <div class="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex flex-col gap-2">
          <button type="button" onclick="if(typeof openPdfViewerModal === 'function') openPdfViewerModal('./assets/pdf/user_guide.pdf', 'CertiFly User Guide')" class="w-full p-2.5 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.967 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18c-2.305 0-4.408.867-6 2.292m0-14.25v14.25"></path></svg>
            <span>CertiFly User Guide</span>
          </button>

          <button type="button" onclick="if(typeof openPdfViewerModal === 'function') openPdfViewerModal('./assets/pdf/eclipse_guide.pdf', 'Licence Renewal Guide')" class="w-full p-2.5 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.967 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18c-2.305 0-4.408.867-6 2.292m0-14.25v14.25"></path></svg>
            <span>Licence Renewal Guide</span>
          </button>

          <button type="button" onclick="if(typeof closeMenu==='function')closeMenu();else if(typeof window.closeMenu==='function')window.closeMenu();setTimeout(()=>{if(typeof startAppTour==='function')startAppTour(0);else if(typeof window.startAppTour==='function')window.startAppTour(0);},150);" class="w-full p-2.5 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer">
            <svg class="w-4 h-4" viewBox="0 0 512 512"><path fill="currentColor" d="m336.76 161l-186.53 82.35c-10.47 4.8-6.95 20.67 4.57 20.67H244a4 4 0 0 1 4 4v89.18c0 11.52 16 15 20.78 4.56L351 175.24A10.73 10.73 0 0 0 336.76 161"/><path fill="none" stroke="currentColor" stroke-miterlimit="10" stroke-width="32" d="M448 256c0-106-86-192-192-192S64 150 64 256s86 192 192 192s192-86 192-192Z"/></svg>
            <span>Replay App Tour</span>
          </button>
    
          <a href="https://forms.gle/oA2XSDomzGF7ioUT8" target="_blank" class="w-full p-2.5 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"></path></svg>
            <span>Send App Feedback</span>
          </a>
        </div>
      </div>
    </div>

  </div>
</div>

<!-- EASTER EGG MODAL DRAWER -->
<div id="easter-egg-modal" class="fixed inset-0 z-[60] bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-between p-4 transition-all duration-300 opacity-0 hidden select-none">
  
  <!-- Header Bar -->
  <div class="w-full max-w-md flex items-center justify-between pt-2 px-2 shrink-0">
    <div class="flex flex-col items-center w-full gap-1">
      <span class="text-xl font-black tracking-wide text-blue-400 uppercase">Flappy Pilot Challenge</span>
      <span class="hidden text-[12px] font-bold px-2.5 py-0.5 rounded-full bg-blue-900/60 text-blue-300 border border-blue-700/50">See how good you are?</span>
    </div>
    <button id="close-flappy-modal-btn" type="button" onclick="if(typeof closeEasterEggModal === 'function') closeEasterEggModal();" class="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center text-sm font-bold transition-all active:scale-95 cursor-pointer">
      ✕
    </button>
  </div>

  <!-- Game Canvas Viewport Container -->
  <div class="w-full max-w-md aspect-square relative flex items-center justify-center my-auto p-2">
    <div id="flappy-game-container" class="w-full h-full rounded-3xl overflow-hidden border border-slate-800/80 shadow-2xl bg-slate-900 relative flex items-center justify-center">
      <canvas id="flappy-canvas" class="w-full h-full object-contain cursor-pointer"></canvas>
    </div>
  </div>

  <!-- Bottom Info & Control Hint with Caption -->
  <div class="text-center pb-2 shrink-0 flex flex-col items-center gap-1.5 select-none">
    <p class="text-[11px] font-medium text-slate-400">Tap screen to flap &amp; dodge storm clouds</p>
    <p class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1">CertiFly™ was made with <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="#f51348" class="inline-block align-middle mx-0.5"><title fill="#f51348">heart-fill</title><path fill="#f51348" d="M16.696 3C14.652 3 12.887 4.197 12 5.943C11.113 4.197 9.348 3 7.304 3C4.374 3 2 5.457 2 8.481s1.817 5.796 4.165 8.073S12 21 12 21s3.374-2.133 5.835-4.446C20.46 14.088 22 11.514 22 8.481S19.626 3 16.696 3"/></svg> by Captain MSZ</p>
  </div>
</div>

<!-- PASSPHRASE MODAL FOR ENCRYPTED .CFB BACKUP & RESTORE -->
<div id="cfb-passphrase-modal" class="fixed inset-0 z-90 bg-black/60 backdrop-blur-xs hidden items-center justify-center p-4">
  <div class="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-xl p-5 flex flex-col gap-3.5">
    <div class="flex items-start justify-between gap-2">
      <div>
        <h4 id="cfb-modal-title" class="text-sm font-extrabold text-slate-800 dark:text-slate-100">Encrypt Backup</h4>
        <p id="cfb-modal-subtitle" class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Enter a passphrase to protect your .cfb file.</p>
      </div>
      <button id="cfb-modal-close-btn" type="button" class="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg cursor-pointer">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"></path></svg>
      </button>
    </div>

    <div class="flex flex-col gap-2.5">
      <div>
        <label for="cfb-passphrase-input" class="text-[10px] font-extrabold text-slate-400 uppercase block mb-1">Backup Passphrase</label>
        <div class="relative">
          <input type="password" id="cfb-passphrase-input" autocomplete="new-password" placeholder="Minimum 4 characters" class="w-full p-2.5 pr-12 rounded-xl border bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500">
          <button id="cfb-passphrase-toggle-btn" type="button" class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-extrabold text-blue-600 dark:text-blue-400 cursor-pointer px-1">Show</button>
        </div>
      </div>

      <div id="cfb-passphrase-confirm-wrap">
        <label for="cfb-passphrase-confirm-input" class="text-[10px] font-extrabold text-slate-400 uppercase block mb-1">Confirm Passphrase</label>
        <input type="password" id="cfb-passphrase-confirm-input" autocomplete="new-password" placeholder="Re-enter passphrase" class="w-full p-2.5 rounded-xl border bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-blue-500">
      </div>

      <p id="cfb-modal-error" class="text-[11px] font-bold text-rose-600 dark:text-rose-400 hidden"></p>
    </div>

    <p class="text-[10px] text-slate-400 leading-snug">CertiFly has no backend server. A forgotten passphrase cannot be recovered.</p>

    <div class="grid grid-cols-2 gap-2 pt-1">
      <button id="cfb-modal-cancel-btn" type="button" class="py-2.5 px-3 text-xs font-bold rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 cursor-pointer">Cancel</button>
      <button id="cfb-modal-submit-btn" type="button" class="py-2.5 px-3 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer">Continue</button>
    </div>
  </div>
</div>
`;

// ==================================================================
// FLAPPY PILOT 2D CANVAS GAME ENGINE & EASTER EGG LIFECYCLE
// ==================================================================
let brandTapCount = 0;
let brandTapTimer = null;

let flappyAnimId = null;
let flappyCanvas = null;
let flappyCtx = null;
let gameState = 'START'; // 'START', 'PLAYING', 'GAMEOVER'

let bird = { x: 80, y: 150, vy: 0, gravity: 0.38, lift: -6.5, radius: 12 };
let pipes = [];
let score = 0;
let highScore = 0;
let frameCount = 0;
let particles = [];

try {
  highScore = parseInt(localStorage.getItem('certifly_flappy_high_score') || '0', 10);
} catch (e) {
  highScore = 0;
}

function resetFlappyGame() {
  bird.y = (flappyCanvas ? flappyCanvas.height / 2 : 150);
  bird.vy = 0;
  pipes = [];
  particles = [];
  score = 0;
  frameCount = 0;
  gameState = 'START';
}

function flap() {
  if (gameState === 'START') {
    gameState = 'PLAYING';
    bird.vy = bird.lift;
    createParticles(bird.x, bird.y, 8);
  } else if (gameState === 'PLAYING') {
    bird.vy = bird.lift;
    createParticles(bird.x - 10, bird.y, 6);
  } else if (gameState === 'GAMEOVER') {
    resetFlappyGame();
    gameState = 'PLAYING';
    bird.vy = bird.lift;
  }
}

function createParticles(x, y, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x,
      y: y + (Math.random() * 8 - 4),
      vx: -2 - Math.random() * 3,
      vy: Math.random() * 2 - 1,
      size: 3 + Math.random() * 3,
      alpha: 1,
      color: Math.random() > 0.4 ? '#38BDF8' : '#F97316'
    });
  }
}

function updateFlappy() {
  if (gameState !== 'PLAYING') return;

  frameCount++;
  bird.vy += bird.gravity;
  bird.y += bird.vy;

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= 0.04;
    if (p.alpha <= 0) particles.splice(i, 1);
  }

  // Spawn obstacles (Storm Cloud Pylons)
  if (frameCount % 90 === 0) {
    const gap = 120;
    const minHeight = 40;
    const maxHeight = flappyCanvas.height - gap - minHeight;
    const topHeight = Math.floor(Math.random() * (maxHeight - minHeight + 1)) + minHeight;

    pipes.push({
      x: flappyCanvas.width,
      top: topHeight,
      bottom: flappyCanvas.height - topHeight - gap,
      width: 44,
      passed: false
    });
  }

  // Move & Collide Pipes
  for (let i = pipes.length - 1; i >= 0; i--) {
    let p = pipes[i];
    p.x -= 2.2;

    // Score increment
    if (!p.passed && p.x + p.width < bird.x) {
      p.passed = true;
      score++;
      if (score > highScore) {
        highScore = score;
        try { localStorage.setItem('certifly_flappy_high_score', highScore.toString()); } catch (e) {}
      }
    }

    // Collision detection
    if (
      bird.x + bird.radius > p.x &&
      bird.x - bird.radius < p.x + p.width &&
      (bird.y - bird.radius < p.top || bird.y + bird.radius > flappyCanvas.height - p.bottom)
    ) {
      triggerGameOver();
    }

    if (p.x + p.width < 0) {
      pipes.splice(i, 1);
    }
  }

  // Ceiling & Floor Bounds
  if (bird.y + bird.radius >= flappyCanvas.height - 15) {
    bird.y = flappyCanvas.height - 15 - bird.radius;
    triggerGameOver();
  }
  if (bird.y - bird.radius <= 0) {
    bird.y = bird.radius;
    bird.vy = 0;
  }
}

function triggerGameOver() {
  gameState = 'GAMEOVER';
  createParticles(bird.x, bird.y, 20);
}

function drawFlappy() {
  if (!flappyCtx || !flappyCanvas) return;
  const w = flappyCanvas.width;
  const h = flappyCanvas.height;

  // Background (Twilight Sky Gradient)
  const bgGrad = flappyCtx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, '#0F172A');
  bgGrad.addColorStop(0.6, '#1E293B');
  bgGrad.addColorStop(1, '#0F172A');
  flappyCtx.fillStyle = bgGrad;
  flappyCtx.fillRect(0, 0, w, h);

  // Stars / Cloud Particles in Background
  flappyCtx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  for (let i = 0; i < 15; i++) {
    const sx = (i * 27 + frameCount * 0.3) % w;
    const sy = (i * 19) % (h * 0.7);
    flappyCtx.fillRect(sx, sy, 2, 2);
  }

  // Draw Particles (Exhaust trail)
  particles.forEach(p => {
    flappyCtx.save();
    flappyCtx.globalAlpha = Math.max(0, p.alpha);
    flappyCtx.fillStyle = p.color;
    flappyCtx.beginPath();
    flappyCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    flappyCtx.fill();
    flappyCtx.restore();
  });

  // Draw Obstacles (Top Storm Clouds & Bottom Radar Antenna Towers)
  pipes.forEach((p, idx) => {
    // ----------------------------------------------------
    // TOP OBSTACLE: Storm Cloud Mass (Hanging from sky)
    // ----------------------------------------------------
    const cloudGrad = flappyCtx.createLinearGradient(p.x, 0, p.x + p.width, p.top);
    cloudGrad.addColorStop(0, '#0F172A');
    cloudGrad.addColorStop(0.7, '#1E293B');
    cloudGrad.addColorStop(1, '#334155');

    flappyCtx.fillStyle = cloudGrad;
    flappyCtx.fillRect(p.x + 4, 0, p.width - 8, p.top);

    // Puffy Cloud Formations at the cloud base
    flappyCtx.fillStyle = '#334155';
    flappyCtx.beginPath();
    flappyCtx.arc(p.x + 6, p.top - 6, 16, 0, Math.PI * 2);
    flappyCtx.arc(p.x + p.width / 2, p.top - 2, 20, 0, Math.PI * 2);
    flappyCtx.arc(p.x + p.width - 6, p.top - 6, 16, 0, Math.PI * 2);
    flappyCtx.fill();

    flappyCtx.fillStyle = '#475569';
    flappyCtx.beginPath();
    flappyCtx.arc(p.x + 10, p.top - 12, 12, 0, Math.PI * 2);
    flappyCtx.arc(p.x + p.width - 10, p.top - 12, 12, 0, Math.PI * 2);
    flappyCtx.fill();

    // Occasional Lightning Flash Effect inside storm cloud
    if ((frameCount + idx * 37) % 50 < 8) {
      flappyCtx.strokeStyle = '#38BDF8';
      flappyCtx.lineWidth = 2;
      flappyCtx.beginPath();
      flappyCtx.moveTo(p.x + p.width / 2, p.top - 32);
      flappyCtx.lineTo(p.x + p.width / 2 - 6, p.top - 18);
      flappyCtx.lineTo(p.x + p.width / 2 + 4, p.top - 12);
      flappyCtx.lineTo(p.x + p.width / 2 - 2, p.top - 2);
      flappyCtx.stroke();
    }

    // ----------------------------------------------------
    // BOTTOM OBSTACLE: Radar Antenna Tower (Rising from ground)
    // ----------------------------------------------------
    const towerY = h - p.bottom;
    const towerW = p.width;

    // Steel Lattice Legs
    flappyCtx.strokeStyle = '#475569';
    flappyCtx.lineWidth = 3;
    flappyCtx.beginPath();
    flappyCtx.moveTo(p.x + 8, towerY);
    flappyCtx.lineTo(p.x + 2, h);
    flappyCtx.moveTo(p.x + towerW - 8, towerY);
    flappyCtx.lineTo(p.x + towerW - 2, h);
    flappyCtx.stroke();

    // Cross Bracing Lattice
    flappyCtx.strokeStyle = '#334155';
    flappyCtx.lineWidth = 1.5;
    const numCrosses = Math.max(2, Math.floor(p.bottom / 25));
    const stepY = p.bottom / numCrosses;
    for (let c = 0; c < numCrosses; c++) {
      const cy1 = towerY + c * stepY;
      const cy2 = towerY + (c + 1) * stepY;
      flappyCtx.beginPath();
      flappyCtx.moveTo(p.x + 6, cy1);
      flappyCtx.lineTo(p.x + towerW - 6, cy2);
      flappyCtx.moveTo(p.x + towerW - 6, cy1);
      flappyCtx.lineTo(p.x + 6, cy2);
      flappyCtx.stroke();
    }

    // Radar Platform at Tower Top
    flappyCtx.fillStyle = '#64748B';
    flappyCtx.fillRect(p.x + 2, towerY, towerW - 4, 8);

    // Red Aviation Warning Beacon (Blinking)
    const isBeaconOn = Math.floor(frameCount / 18) % 2 === 0;
    flappyCtx.fillStyle = isBeaconOn ? '#EF4444' : '#7F1D1D';
    flappyCtx.beginPath();
    flappyCtx.arc(p.x + towerW / 2, towerY - 4, 4, 0, Math.PI * 2);
    flappyCtx.fill();

    if (isBeaconOn) {
      flappyCtx.fillStyle = 'rgba(239, 68, 68, 0.4)';
      flappyCtx.beginPath();
      flappyCtx.arc(p.x + towerW / 2, towerY - 4, 9, 0, Math.PI * 2);
      flappyCtx.fill();
    }
  });

  // Draw Ground Line
  flappyCtx.fillStyle = '#334155';
  flappyCtx.fillRect(0, h - 15, w, 15);
  flappyCtx.fillStyle = '#38BDF8';
  flappyCtx.fillRect(0, h - 15, w, 2);

  // Draw Aircraft (Jet)
  flappyCtx.save();
  flappyCtx.translate(bird.x, bird.y);

  let angle = Math.min(Math.max(bird.vy * 0.07, -0.4), 0.6);
  flappyCtx.rotate(angle);

  // Wings
  flappyCtx.fillStyle = '#64748B';
  flappyCtx.beginPath();
  flappyCtx.moveTo(-6, -2);
  flappyCtx.lineTo(-14, -10);
  flappyCtx.lineTo(-2, -2);
  flappyCtx.closePath();
  flappyCtx.fill();

  // Main Jet Body
  flappyCtx.fillStyle = '#F8FAFC';
  flappyCtx.beginPath();
  flappyCtx.ellipse(0, 0, 15, 8, 0, 0, Math.PI * 2);
  flappyCtx.fill();

  // Cockpit Canopy
  flappyCtx.fillStyle = '#38BDF8';
  flappyCtx.beginPath();
  flappyCtx.ellipse(4, -3, 6, 4, 0, 0, Math.PI * 2);
  flappyCtx.fill();

  // Red Tail Fin
  flappyCtx.fillStyle = '#EF4444';
  flappyCtx.beginPath();
  flappyCtx.moveTo(-10, 0);
  flappyCtx.lineTo(-16, -11);
  flappyCtx.lineTo(-6, -3);
  flappyCtx.closePath();
  flappyCtx.fill();

  flappyCtx.restore();

  // UI Overlay: Score
  flappyCtx.fillStyle = '#FFFFFF';
  flappyCtx.font = 'bold 20px sans-serif';
  flappyCtx.textAlign = 'center';

  if (gameState === 'PLAYING') {
    flappyCtx.fillText(score.toString(), w / 2, 36);
  } else if (gameState === 'START') {
    flappyCtx.fillStyle = '#38BDF8';
    flappyCtx.font = 'black 22px sans-serif';
    flappyCtx.fillText('FLAPPY PILOT', w / 2, h / 2 - 35);

    flappyCtx.fillStyle = '#F8FAFC';
    flappyCtx.font = '12px sans-serif';
    flappyCtx.fillText('Tap Screen or Press Space to Take Off', w / 2, h / 2 + 10);

    if (highScore > 0) {
      flappyCtx.fillStyle = '#94A3B8';
      flappyCtx.font = '11px sans-serif';
      flappyCtx.fillText('BEST SCORE: ' + highScore, w / 2, h / 2 + 40);
    }
  } else if (gameState === 'GAMEOVER') {
    flappyCtx.fillStyle = '#EF4444';
    flappyCtx.font = 'black 22px sans-serif';
    flappyCtx.fillText('MAYDAY! MAYDAY!', w / 2, h / 2 - 40);

    flappyCtx.fillStyle = '#F8FAFC';
    flappyCtx.font = 'bold 15px sans-serif';
    flappyCtx.fillText('SCORE: ' + score, w / 2, h / 2 - 10);

    flappyCtx.fillStyle = '#38BDF8';
    flappyCtx.font = '12px sans-serif';
    flappyCtx.fillText('BEST FLIGHT: ' + highScore, w / 2, h / 2 + 15);

    flappyCtx.fillStyle = '#F1F5F9';
    flappyCtx.font = 'bold 12px sans-serif';
    flappyCtx.fillText('Tap to Fly Again', w / 2, h / 2 + 50);
  }
}

function renderFlappyLoop() {
  updateFlappy();
  drawFlappy();
  flappyAnimId = requestAnimationFrame(renderFlappyLoop);
}

function handleFlappyInput(e) {
  if (e.type === 'keydown' && e.code !== 'Space') return;
  if (e.type === 'keydown') e.preventDefault();
  flap();
}

export function launchFlappyGame() {
  const container = document.getElementById('flappy-game-container');
  flappyCanvas = document.getElementById('flappy-canvas');
  if (!container || !flappyCanvas) return;

  flappyCtx = flappyCanvas.getContext('2d');
  
  const rect = container.getBoundingClientRect();
  flappyCanvas.width = Math.floor(rect.width || 300);
  flappyCanvas.height = Math.floor(rect.height || 300);

  resetFlappyGame();

  flappyCanvas.removeEventListener('click', handleFlappyInput);
  flappyCanvas.addEventListener('click', handleFlappyInput);

  window.removeEventListener('keydown', handleFlappyInput);
  window.addEventListener('keydown', handleFlappyInput);

  if (!flappyAnimId) {
    renderFlappyLoop();
  }
}

export function dismissFlappyGame() {
  if (flappyAnimId) {
    cancelAnimationFrame(flappyAnimId);
    flappyAnimId = null;
  }
  window.removeEventListener('keydown', handleFlappyInput);
}

export function handleBrandCardTap() {
  brandTapCount++;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(20);
  }
  
  if (brandTapCount >= 14) {
    brandTapCount = 0;
    openEasterEggModal();
  } else {
    clearTimeout(brandTapTimer);
    brandTapTimer = setTimeout(() => {
      brandTapCount = 0;
    }, 2000);
  }
}

export function openEasterEggModal() {
  const modal = document.getElementById('easter-egg-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  requestAnimationFrame(() => {
    modal.classList.remove('opacity-0');
  });
  launchFlappyGame();
}

export function closeEasterEggModal() {
  const modal = document.getElementById('easter-egg-modal');
  if (modal) {
    modal.classList.add('opacity-0');
    setTimeout(() => {
      modal.classList.add('hidden');
    }, 300);
  }
  dismissFlappyGame();
}

if (typeof window !== 'undefined') {
  window.handleBrandCardTap = handleBrandCardTap;
  window.openEasterEggModal = openEasterEggModal;
  window.closeEasterEggModal = closeEasterEggModal;
  window.launchFlappyGame = launchFlappyGame;
  window.dismissFlappyGame = dismissFlappyGame;
}
