"use client";

import Image from "next/image";
import Link from "next/link";
import { memo } from "react";

import { navElements } from "@/constants";
import { ActiveElement, NavbarProps, ShapesMenuProps } from "@/types/type";

import { Mark } from "./Mark";
import { Button } from "./ui/button";
import ShapesMenu from "./ShapesMenu";
import ActiveUsers from "./users/ActiveUsers";
import { NewThread } from "./comments/NewThread";

const Navbar = ({
  activeElement,
  imageInputRef,
  handleImageUpload,
  handleActiveElement,
}: NavbarProps) => {
  const isActive = (value: string | Array<ActiveElement>) =>
    (activeElement && activeElement.value === value) ||
    (Array.isArray(value) &&
      value.some((val) => val?.value === activeElement?.value));

  return (
    <nav className='editor-bar' aria-label='Canvas tools'>
      <Link
        href='/'
        prefetch={false}
        aria-label='Enigma home'
        className='editor-brand'
      >
        <Mark />
        <span>Enigma</span>
      </Link>

      <ul className='editor-tools'>
        {navElements.map((item) => (
          <li
            key={item.name}
            onClick={() => {
              if (Array.isArray(item.value)) return;
              handleActiveElement(item as ActiveElement);
            }}
            data-tool={Array.isArray(item.value) ? "shapes" : item.value}
            data-active={
              isActive(item.value) ||
              (!activeElement?.value && item.value === "select")
            }
          >
            {Array.isArray(item.value) ? (
              <ShapesMenu
                item={item as ShapesMenuProps["item"]}
                activeElement={activeElement}
                imageInputRef={imageInputRef}
                handleActiveElement={handleActiveElement}
                handleImageUpload={handleImageUpload}
              />
            ) : item.value === "comments" ? (
              <NewThread>
                <Button title={item.name}>
                  <Image
                    src={item.icon}
                    alt={item.name}
                    width={19}
                    height={19}
                  />
                </Button>
              </NewThread>
            ) : (
              <Button
                title={item.value === "reset" ? "Reset canvas" : item.name}
              >
                <Image src={item.icon} alt={item.name} width={19} height={19} />
              </Button>
            )}
          </li>
        ))}
      </ul>

      <div className='editor-presence'>
        <span>Shared canvas</span>
        <ActiveUsers />
      </div>
    </nav>
  );
};

export default memo(
  Navbar,
  (prevProps, nextProps) => prevProps.activeElement === nextProps.activeElement
);
