// FIX: Renamed the icon to 'HomeIcon' so it doesn't clash with the page name
import { Home as HomeIcon, Search, Bell, Mail, User, Image as ImageIcon, Smile, ListTodo } from "lucide-react";

// FIX: Renamed the function to 'HomePage'
export default function HomePage() {
  return (
    <div className="flex w-full selection:bg-green-500/30">
      
      {/* 1. DESKTOP SIDEBAR */}
      <aside className="hidden md:flex flex-col w-64 lg:w-72 p-4 border-r border-gray-800 sticky top-0 h-screen justify-between">
        <div>
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8 px-2 cursor-pointer">
            <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center shadow-[0_0_15px_rgba(34,197,94,0.4)]">
               <span className="text-black font-black text-xl">K</span>
            </div>
            <h1 className="text-2xl font-black tracking-widest">KOKO</h1>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1 text-lg font-medium">
            <div className="p-3 bg-gray-800/50 text-green-500 rounded-xl cursor-pointer flex items-center gap-4">
              <HomeIcon size={24} /> <span>Home</span>
            </div>
            <div className="p-3 hover:bg-gray-800/50 rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 transition">
              <Search size={24} /> <span>Explore</span>
            </div>
            <div className="p-3 hover:bg-gray-800/50 rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 transition">
              <Bell size={24} /> <span>Notifications</span>
            </div>
            <div className="p-3 hover:bg-gray-800/50 rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 transition">
              <Mail size={24} /> <span>Messages</span>
            </div>
            <div className="p-3 hover:bg-gray-800/50 rounded-xl cursor-pointer flex items-center gap-4 text-gray-300 transition">
              <User size={24} /> <span>Profile</span>
            </div>
          </nav>

          {/* Post Button Desktop */}
          <button className="mt-8 w-full bg-green-500 text-black font-bold text-lg py-3 rounded-full hover:bg-green-400 transition shadow-[0_0_15px_rgba(34,197,94,0.3)]">
            Post
          </button>
        </div>

        {/* User Profile Bottom */}
        <div className="flex items-center gap-3 p-3 hover:bg-gray-800/50 rounded-full cursor-pointer transition">
          <div className="w-10 h-10 bg-gray-700 rounded-full"></div>
          <div>
            <p className="font-bold text-sm">Your Name</p>
            <p className="text-gray-500 text-sm">@username</p>
          </div>
        </div>
      </aside>

      {/* 2. MAIN FEED */}
      <main className="flex-1 border-r border-gray-800 pb-20 md:pb-0 min-h-screen">
        {/* Top Header */}
        <header className="sticky top-0 bg-[#0F172A]/80 backdrop-blur-xl p-4 border-b border-gray-800 z-10 flex justify-between items-center cursor-pointer">
          <h2 className="text-xl font-bold">Home</h2>
          <div className="md:hidden w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center text-black font-black">
            K
          </div>
        </header>

        {/* Post Input Box */}
        <div className="p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition">
          <div className="w-10 h-10 bg-gray-700 rounded-full flex-shrink-0 cursor-pointer"></div>
          <div className="w-full flex flex-col">
            <input 
              type="text" 
              placeholder="What's happening?!" 
              className="bg-transparent w-full outline-none text-xl placeholder-gray-600 py-2"
            />
            <div className="flex justify-between items-center mt-4 border-t border-gray-800 pt-3">
              <div className="flex gap-4 text-green-500">
                <button className="hover:bg-green-500/10 p-2 rounded-full transition"><ImageIcon size={20} /></button>
                <button className="hover:bg-green-500/10 p-2 rounded-full transition"><ListTodo size={20} /></button>
                <button className="hover:bg-green-500/10 p-2 rounded-full transition"><Smile size={20} /></button>
              </div>
              <button className="bg-green-500 text-black font-bold px-5 py-1.5 rounded-full hover:bg-green-400 transition disabled:opacity-50">
                Post
              </button>
            </div>
          </div>
        </div>

        {/* Dummy Feed Posts */}
        {[1, 2, 3].map((post) => (
          <div key={post} className="p-4 border-b border-gray-800 flex gap-3 hover:bg-gray-900/30 transition cursor-pointer">
            <div className="w-10 h-10 bg-gray-700 rounded-full flex-shrink-0"></div>
            <div className="w-full">
              <div className="flex items-center gap-2">
                <span className="font-bold hover:underline">Koko User {post}</span>
                <span className="text-gray-500 text-sm">@user{post} · 2m</span>
              </div>
              <p className="mt-1 text-[15px] leading-relaxed">This is a live feed test on KOKO! The UI is clean, premium, and 100% free for everyone. 🚀 Let's build the best social app.</p>
              
              {/* Interaction Buttons */}
              <div className="flex justify-between mt-3 text-gray-500 max-w-md">
                <button className="hover:text-blue-400 transition flex items-center gap-1 text-sm"><Mail size={16}/> 12</button>
                <button className="hover:text-green-400 transition flex items-center gap-1 text-sm"><ListTodo size={16}/> 4</button>
                <button className="hover:text-pink-500 transition flex items-center gap-1 text-sm"><Smile size={16}/> 45</button>
              </div>
            </div>
          </div>
        ))}
      </main>

      {/* 3. RIGHT SIDEBAR */}
      <aside className="hidden lg:block w-80 p-4">
        <div className="bg-gray-900/50 border border-gray-800 rounded-2xl p-4 sticky top-4">
          <h3 className="font-bold text-xl mb-4">Trends for you</h3>
          <div className="space-y-4 cursor-pointer">
            <div className="hover:bg-gray-800/50 p-2 -m-2 rounded-lg transition">
              <p className="text-gray-500 text-xs">Trending in Tech</p>
              <p className="font-bold mt-0.5">#KOKO</p>
              <p className="text-gray-500 text-xs mt-0.5">15.4K posts</p>
            </div>
            <div className="hover:bg-gray-800/50 p-2 -m-2 rounded-lg transition">
              <p className="text-gray-500 text-xs">Free Speech</p>
              <p className="font-bold mt-0.5">#AllFree</p>
              <p className="text-gray-500 text-xs mt-0.5">50.2K posts</p>
            </div>
          </div>
        </div>
      </aside>

      {/* 4. MOBILE BOTTOM NAVIGATION */}
      <nav className="md:hidden fixed bottom-0 w-full bg-[#0F172A]/90 backdrop-blur-xl border-t border-gray-800 flex justify-around p-4 pb-safe z-50 text-gray-400">
        <HomeIcon size={26} className="text-green-500" />
        <Search size={26} className="hover:text-white transition" />
        <Bell size={26} className="hover:text-white transition" />
        <Mail size={26} className="hover:text-white transition" />
      </nav>
    </div>
  );
}