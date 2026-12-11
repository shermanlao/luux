'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import AdminTable from '@/components/ui/AdminTable';
import Button from '@/components/ui/Button';
import HtmlField from '@/components/ui/HtmlField';
import { TextInput } from '@/components/ui/FormField';
import ToggleSwitch from '@/components/ui/ToggleSwitch';
import { showSaveNotice } from '@/components/ui/SaveNotice';
import type { Collection } from '@/lib/types';

function plainText(value: string) {
  return value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

const emptyDraft = (): Collection => ({
  id: 0,
  title: '',
  handle: '',
  description: '',
  image: '',
  sort_order: 0,
  published: false,
  products_count: 0,
  parent_id: null,
});

export default function AdminCollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState<Collection>(emptyDraft);

  const parentOptions = useMemo(
    () => collections.filter((row) => row.parent_id == null),
    [collections]
  );

  function reload() {
    return fetch('/api/admin/collections')
      .then((res) => res.json())
      .then((data) => setCollections(data.collections || []))
      .catch(() => setCollections([]));
  }

  useEffect(() => {
    reload().finally(() => setLoading(false));
  }, []);

  function toggle(id: number) {
    setOpenId((current) => (current === id ? null : id));
  }

  async function save(collection: Collection) {
    const response = await fetch(`/api/admin/collections/${collection.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(collection),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      showSaveNotice(body.error || 'Could not save collection', 'error');
      return;
    }
    showSaveNotice('Collection saved');
    await reload();
  }

  async function createCollection() {
    const response = await fetch('/api/admin/collections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      showSaveNotice(body.error || 'Could not create collection', 'error');
      return;
    }
    showSaveNotice('Collection created');
    setCreateOpen(false);
    setDraft(emptyDraft());
    await reload();
    if (body.collection?.id) setOpenId(body.collection.id);
  }

  return (
    <div className="w-full px-6 py-10">
      <AdminPageHeader
        title="Collections"
        actions={
          <Button helpKey="admin.collection.create" onClick={() => setCreateOpen((open) => !open)}>
            {createOpen ? 'Cancel' : 'Add collection'}
          </Button>
        }
      />

      {createOpen ? (
        <div className="mb-8 rounded border border-gray-200 bg-gray-50 p-5">
          <TextInput
            label="Title"
            value={draft.title}
            onChange={(e) => setDraft((current) => ({ ...current, title: e.target.value }))}
          />
          <TextInput
            className="mt-3"
            label="Handle"
            value={draft.handle}
            onChange={(e) => setDraft((current) => ({ ...current, handle: e.target.value }))}
          />
          <label className="mt-3 block text-sm">
            <span className="mb-1 block text-gray-700">Parent collection</span>
            <select
              className="w-full rounded border border-gray-300 px-3 py-2"
              value={draft.parent_id ?? ''}
              data-help-key="admin.collection.parent"
              onChange={(e) =>
                setDraft((current) => ({
                  ...current,
                  parent_id: e.target.value ? Number(e.target.value) : null,
                }))
              }
            >
              <option value="">Top level</option>
              {parentOptions.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.title}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-3">
            <ToggleSwitch
            helpKey="admin.collection.save"
            label="Published"
            checked={draft.published}
            onChange={(value) => setDraft((current) => ({ ...current, published: value }))}
          />
          </div>
          <HtmlField
            className="mt-3"
            label="Description"
            rows={4}
            value={draft.description}
            onChange={(value) => setDraft((current) => ({ ...current, description: value }))}
          />
          <div className="mt-4">
            <Button helpKey="admin.collection.create" onClick={() => createCollection()}>
              Create collection
            </Button>
          </div>
        </div>
      ) : null}

      <AdminTable
        columns={['Title', 'Handle', 'Parent', 'Products', 'Description', '']}
        loading={loading}
        empty={!collections.length}
      >
        {collections.map((collection, index) => {
          const open = openId === collection.id;
          const summary = plainText(collection.description);
          return (
            <Fragment key={collection.id}>
              <tr className="cursor-pointer hover:bg-gray-50" onClick={() => toggle(collection.id)}>
                <td className="px-6 py-3">{collection.title}</td>
                <td className="px-6 py-3">{collection.handle}</td>
                <td className="px-6 py-3">{collection.parent?.title || '—'}</td>
                <td className="px-6 py-3">{collection.products_count}</td>
                <td className="max-w-md px-6 py-3 text-gray-600">
                  <span className="line-clamp-2">{summary || '—'}</span>
                </td>
                <td className="px-6 py-3 text-right">
                  <Button
                    helpKey="admin.collection.edit"
                    variant="secondary"
                    aria-expanded={open}
                    onClick={(event) => {
                      event.stopPropagation();
                      toggle(collection.id);
                    }}
                  >
                    {open ? 'Close' : 'Edit'}
                  </Button>
                </td>
              </tr>
              {open ? (
                <tr>
                  <td colSpan={6} className="bg-gray-50 px-6 py-5">
                    <TextInput
                      label="Title"
                      value={collection.title}
                      onChange={(e) =>
                        setCollections((current) =>
                          current.map((row, i) => (i === index ? { ...row, title: e.target.value } : row))
                        )
                      }
                    />
                    <TextInput
                      className="mt-3"
                      label="Handle"
                      value={collection.handle}
                      onChange={(e) =>
                        setCollections((current) =>
                          current.map((row, i) => (i === index ? { ...row, handle: e.target.value } : row))
                        )
                      }
                    />
                    <label className="mt-3 block text-sm">
                      <span className="mb-1 block text-gray-700">Parent collection</span>
                      <select
                        className="w-full rounded border border-gray-300 px-3 py-2"
                        value={collection.parent_id ?? ''}
                        data-help-key="admin.collection.parent"
                        onChange={(e) =>
                          setCollections((current) =>
                            current.map((row, i) =>
                              i === index
                                ? {
                                    ...row,
                                    parent_id: e.target.value ? Number(e.target.value) : null,
                                    parent:
                                      parentOptions.find((opt) => String(opt.id) === e.target.value) || null,
                                  }
                                : row
                            )
                          )
                        }
                      >
                        <option value="">Top level</option>
                        {parentOptions
                          .filter((row) => row.id !== collection.id)
                          .map((row) => (
                            <option key={row.id} value={row.id}>
                              {row.title}
                            </option>
                          ))}
                      </select>
                    </label>
                    <div className="mt-3">
                      <ToggleSwitch
                        helpKey="admin.collection.save"
                        label="Published"
                        checked={collection.published}
                        onChange={(value) =>
                          setCollections((current) =>
                            current.map((row, i) => (i === index ? { ...row, published: value } : row))
                          )
                        }
                      />
                    </div>
                    <HtmlField
                      className="mt-3"
                      label="Description"
                      rows={4}
                      value={collection.description}
                      onChange={(value) =>
                        setCollections((current) =>
                          current.map((row, i) => (i === index ? { ...row, description: value } : row))
                        )
                      }
                    />
                    <div className="mt-4">
                      <Button helpKey="admin.collection.save" onClick={() => save(collection)}>
                        Save collection
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : null}
            </Fragment>
          );
        })}
      </AdminTable>
    </div>
  );
}