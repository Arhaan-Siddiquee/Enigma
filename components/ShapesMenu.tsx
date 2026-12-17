"use client";

import Image from "next/image";
import { ChevronDown } from "lucide-react";

import { ShapesMenuProps } from "@/types/type";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Button } from "./ui/button";

const ShapesMenu = ({
  item,
  activeElement,
  handleActiveElement,
  handleImageUpload,
  imageInputRef,
}: ShapesMenuProps) => {
  const isDropdownElem = item.value.some(
    (elem) => elem?.value === activeElement.value
  );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label='Shapes and images'
            title='Shapes and images'
            onClick={() => handleActiveElement(item)}
          >
            <Image
              src={isDropdownElem ? activeElement.icon : item.icon}
              alt={item.name}
              width={19}
              height={19}
            />
            <ChevronDown size={13} aria-hidden='true' />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          className='editor-menu editor-shapes'
          sideOffset={12}
        >
          {item.value.map((elem) => (
            <Button
              key={elem?.name}
              onClick={() => {
                handleActiveElement(elem);
              }}
              data-selected={activeElement.value === elem?.value}
            >
              <Image src={elem?.icon as string} alt='' width={17} height={17} />
              <span>{elem?.name}</span>
            </Button>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <input
        type='file'
        className='hidden'
        ref={imageInputRef}
        accept='image/*'
        onChange={handleImageUpload}
      />
    </>
  );
};

export default ShapesMenu;
