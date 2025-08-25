
import React, { useState, useMemo } from 'react';
import { useAdminData, AdminActionType } from './AdminDataContext';
import { Post } from '../../types';
import { Table, TableRow, TableCell } from '../common/Table';
import { Search, Trash2 } from 'lucide-react';

export const ContentManagement: React.FC = () => {
    const { state, dispatch } = useAdminData();
    const [search, setSearch] = useState('');

    const filteredPosts = useMemo(() => {
        return state.posts.filter(post => 
            post.author.toLowerCase().includes(search.toLowerCase()) || 
            post.content.toLowerCase().includes(search.toLowerCase())
        );
    }, [state.posts, search]);

    const handleDelete = (post: Post) => {
        if(window.confirm(`Are you sure you want to delete this post by ${post.author}?`)) {
            dispatch({ type: AdminActionType.DELETE_POST, payload: { id: post.id } });
        }
    };

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-text-primary-dark">Content Moderation</h1>
            <div className="bg-surface-dark p-4 rounded-lg border border-border-dark flex flex-wrap gap-4 items-center">
                <div className="relative flex-grow">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary-dark" size={18} />
                    <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${state.posts.length} posts...`} className="w-full bg-background-dark p-2 pl-10 rounded-md border border-border-dark"/>
                </div>
            </div>

            <Table headers={['Author', 'Content Preview', 'Posted On', 'Forum', 'Actions']}>
                {filteredPosts.map(post => (
                    <TableRow key={post.id}>
                        <TableCell isPrimary>
                            <div className="flex items-center gap-3">
                                <img src={post.avatar} alt={post.author} className="w-10 h-10 rounded-full"/>
                                <p className="font-bold">{post.author}</p>
                            </div>
                        </TableCell>
                        <TableCell>
                            <p className="max-w-md truncate">{post.content}</p>
                        </TableCell>
                        <TableCell>{post.time}</TableCell>
                        <TableCell>{post.forumId || 'N/A'}</TableCell>
                        <TableCell>
                            <button onClick={() => handleDelete(post)} className="p-2 hover:bg-border-dark rounded-md text-red-400" title="Delete Post">
                                <Trash2 size={16}/>
                            </button>
                        </TableCell>
                    </TableRow>
                ))}
            </Table>
        </div>
    );
};
