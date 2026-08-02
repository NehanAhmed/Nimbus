import React from 'react'

const Navbar = () => {
    const NAV_ITEMS = [
        {id:1, name: 'Features', href: '/'},
        {id:2, name: 'Enterprise', href: '/'},
        {id:3, name: 'Pricing', href: '/'},
        {id:4, name: 'Resources', href: '/'},
        {id:5, name: 'Company', href: '/'}
    ]
  return (
    <nav className='w-full max-w-7xl py-4 h-16 flex items-center justify-between px-4 mx-auto'>
        <div>
            <h1 className='text-xl font-semibold'>nimbus</h1>
        </div> 
        <div className='flex items-center justify-center gap-4 '>
            {NAV_ITEMS.map((val)=>(
                <p key={val.id} className='text-sm'>
                    {val.name}
                </p>
            ))}
        </div>
        <div>
            <button></button>
        </div>
    </nav>
  )
}

export default Navbar