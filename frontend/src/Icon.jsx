const paths = {
  Show: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  Hide: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM4 4l16 16',
  'Mock Interview': 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  'Communication Test': 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
  'My Resumes': 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  'Job Tracker': 'M4 8h16v12H4zM9 8V5h6v3M4 13h16',
  Calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  Notifications: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  'My Learnings': 'M12 6c-2-2-6-2-8-1v13c2-1 6-1 8 1 2-2 6-2 8-1V5c-2-1-6-1-8 1zM12 6v13',
  'My Certificates': 'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 14l-2 7 5-3 5 3-2-7',
  Badges: 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z',
  'Progress Dashboard': 'M4 20h16M7 20v-6M12 20V9M17 20V4',
  Profile: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1-5 15-5 16 0',
  History: 'M4 12a8 8 0 1 0 3-6.2M4 4v4h4M12 8v5l3 2',
}

export default function Icon({ name, size = 18 }) {
  return (
    <svg aria-hidden="true" className="shrink-0" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}
